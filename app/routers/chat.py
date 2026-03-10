from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, func, update

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User, Chat, Message, Match
from app.schemas.schemas import SendMessageRequest, MessageResponse, MessageOut
from app.services.pusher_service import notify_new_message, notify_message_read, auth_pusher_channel
from app.services.email_service import send_new_message_notification

router = APIRouter(prefix="/api/chats", tags=["Chat"])


async def _verify_chat_access(chat_id: str, user: User, db: AsyncSession) -> Chat:
    """Ensure the user is a participant in this chat."""
    result = await db.execute(
        select(Chat).where(Chat.id == chat_id)
    )
    chat = result.scalar_one_or_none()
    if not chat:
        raise HTTPException(404, "Chat not found")

    match = await db.get(Match, chat.match_id)
    if not match or (match.user1_id != user.id and match.user2_id != user.id):
        raise HTTPException(403, "You are not a participant in this chat")

    return chat


@router.get("")
async def list_chats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    List all chats for the current user, with the latest message
    and unread count for each.
    """
    # Get all matches the user is part of
    matches_result = await db.execute(
        select(Match).where(
            or_(Match.user1_id == current_user.id, Match.user2_id == current_user.id)
        )
    )
    matches = matches_result.scalars().all()

    chats = []
    for match in matches:
        if not match.chat:
            continue

        chat = match.chat
        other_id = match.user2_id if match.user1_id == current_user.id else match.user1_id
        other_user = await db.get(User, other_id)
        if not other_user:
            continue

        # Last message
        last_msg_result = await db.execute(
            select(Message)
            .where(Message.chat_id == chat.id)
            .order_by(Message.created_at.desc())
            .limit(1)
        )
        last_msg = last_msg_result.scalar_one_or_none()

        # Unread count
        unread_result = await db.execute(
            select(func.count(Message.id)).where(
                and_(
                    Message.chat_id == chat.id,
                    Message.sender_id != current_user.id,
                    Message.read_at == None,
                )
            )
        )
        unread = unread_result.scalar() or 0

        chats.append({
            "chat_id": chat.id,
            "match_id": match.id,
            "other_user": {
                "id": other_user.id,
                "name": other_user.profile.name if other_user.profile else "Unknown",
                "photo": other_user.profile.photos[0] if other_user.profile and other_user.profile.photos else None,
                "last_active": other_user.last_active,
            },
            "last_message": {
                "content": last_msg.content,
                "sender_id": last_msg.sender_id,
                "created_at": last_msg.created_at,
            } if last_msg else None,
            "unread_count": unread,
        })

    # Sort by last message time
    chats.sort(key=lambda c: c["last_message"]["created_at"] if c["last_message"] else datetime.min.replace(tzinfo=timezone.utc), reverse=True)
    return {"chats": chats}


@router.get("/{chat_id}/messages")
async def get_messages(
    chat_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(30, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get paginated message history for a chat (newest first)."""
    await _verify_chat_access(chat_id, current_user, db)

    total_result = await db.execute(
        select(func.count(Message.id)).where(Message.chat_id == chat_id)
    )
    total = total_result.scalar() or 0

    result = await db.execute(
        select(Message)
        .where(Message.chat_id == chat_id)
        .order_by(Message.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    messages = result.scalars().all()

    return {
        "messages": [
            {
                "id": m.id,
                "sender_id": m.sender_id,
                "content": m.content,
                "read_at": m.read_at,
                "created_at": m.created_at,
            }
            for m in reversed(messages)  # Return chronological order
        ],
        "total": total,
        "page": page,
        "has_more": total > page * page_size,
    }


@router.post("/{chat_id}/messages", response_model=MessageResponse, status_code=201)
async def send_message(
    chat_id: str,
    data: SendMessageRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Send a message in a chat.
    - Validates user is a match participant
    - Saves to DB
    - Pushes real-time event via Pusher
    - Sends email notification if recipient is inactive
    """
    chat = await _verify_chat_access(chat_id, current_user, db)

    message = Message(
        chat_id=chat_id,
        sender_id=current_user.id,
        content=data.content,
    )
    db.add(message)
    await db.flush()

    # ── Real-time push ──
    notify_new_message(chat_id, {
        "id": message.id,
        "chat_id": chat_id,
        "sender_id": current_user.id,
        "content": message.content,
        "created_at": message.created_at.isoformat(),
    })

    # ── Email the recipient if they haven't been active recently ──
    match = await db.get(Match, chat.match_id)
    other_id = match.user2_id if match.user1_id == current_user.id else match.user1_id
    other_user = await db.get(User, other_id)

    if other_user:
        inactive_threshold = datetime.now(timezone.utc).timestamp() - 3600  # 1 hour
        if other_user.last_active.timestamp() < inactive_threshold:
            sender_name = current_user.profile.name if current_user.profile else "Someone"
            await send_new_message_notification(other_user.email, sender_name)

    return MessageResponse(
        id=message.id,
        chat_id=message.chat_id,
        sender_id=message.sender_id,
        content=message.content,
        read_at=message.read_at,
        created_at=message.created_at,
    )


@router.post("/{chat_id}/messages/{message_id}/read", response_model=MessageOut)
async def mark_message_read(
    chat_id: str,
    message_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark a message as read and notify the sender via Pusher."""
    await _verify_chat_access(chat_id, current_user, db)

    result = await db.execute(
        select(Message).where(
            Message.id == message_id,
            Message.chat_id == chat_id,
            Message.sender_id != current_user.id,  # Can't mark own messages as read
            Message.read_at == None,
        )
    )
    message = result.scalar_one_or_none()
    if not message:
        return {"message": "Already read or not found"}

    message.read_at = datetime.now(timezone.utc)
    notify_message_read(chat_id, message_id)
    return {"message": "Marked as read"}


@router.post("/pusher/auth")
async def pusher_auth(
    socket_id: str,
    channel_name: str,
    current_user: User = Depends(get_current_user),
):
    """
    Authenticate private Pusher channels.
    Called automatically by the Pusher JS SDK.
    """
    # Only allow users to subscribe to their own channels
    if not channel_name.startswith(f"private-user-{current_user.id}") and \
       not channel_name.startswith("private-chat-"):
        raise HTTPException(403, "Forbidden channel")

    return auth_pusher_channel(socket_id, channel_name, current_user.id)
