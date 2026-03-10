from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, func
import math

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User, Profile, Like, Match, Chat, Block
from app.schemas.schemas import LikeRequest, LikeResponse, MatchResponse, MessageOut
from app.services.pusher_service import notify_new_match
from app.services.email_service import send_match_notification

router = APIRouter(prefix="/api", tags=["Matching"])

FREE_DAILY_LIKES = 20


def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Calculate distance in km between two coordinates."""
    R = 6371
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng/2)**2
    return R * 2 * math.asin(math.sqrt(a))


# ── Discovery Feed ────────────────────────────────────────────────────────────

@router.get("/discovery", tags=["Discovery"])
async def get_discovery_feed(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Returns paginated list of profiles for the discovery feed.

    Filters applied:
    - Matches the user's gender preference
    - Excludes already-liked, matched, blocked, and own profile
    - Sorted by last_active DESC (most recently active first)
    - Distance filter applied in Python using Haversine formula
    """
    profile = current_user.profile
    if not profile:
        raise HTTPException(400, "Set up your profile before browsing")

    # ── Collect excluded user IDs ──
    liked_result = await db.execute(
        select(Like.receiver_id).where(Like.sender_id == current_user.id)
    )
    liked_ids = {r for r in liked_result.scalars()}

    blocked_result = await db.execute(
        select(Block.blocked_id).where(Block.blocker_id == current_user.id)
    )
    blocked_ids = {r for r in blocked_result.scalars()}

    exclude_ids = liked_ids | blocked_ids | {current_user.id}

    # ── Build base query ──
    query = (
        select(User)
        .join(Profile, User.id == Profile.user_id)
        .where(
            and_(
                User.id.notin_(exclude_ids),
                User.is_banned == False,
                Profile.is_visible == True,
                Profile.gender.in_(profile.interested_in) if "everyone" not in profile.interested_in else True,
            )
        )
        .order_by(User.last_active.desc())
    )

    result = await db.execute(query)
    all_users = result.scalars().all()

    # ── Apply distance + age filter in Python ──
    filtered = []
    for user in all_users:
        p = user.profile
        if not p:
            continue

        # Age filter
        age = _compute_age(p)
        if not (profile.min_age_pref <= age <= profile.max_age_pref):
            continue

        # Distance filter (skip if either user has no location)
        distance = None
        if profile.lat and profile.lng and p.lat and p.lng:
            distance = _haversine_km(profile.lat, profile.lng, p.lat, p.lng)
            if distance > profile.max_distance_km:
                continue

        filtered.append((user, p, distance))

    # ── Paginate ──
    total = len(filtered)
    start = (page - 1) * page_size
    page_items = filtered[start:start + page_size]

    items = []
    for user, p, distance in page_items:
        items.append({
            "user_id": user.id,
            "name": p.name,
            "age": _compute_age(p),
            "gender": p.gender,
            "bio": p.bio,
            "photos": p.photos,
            "interests": p.interests,
            "location_name": p.location_name,
            "distance_km": round(distance, 1) if distance else None,
            "looking_for": p.looking_for,
            "last_active": user.last_active,
        })

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "has_next": start + page_size < total,
    }


def _compute_age(profile: Profile) -> int:
    if not hasattr(profile, 'birth_date') or not profile.birth_date:
        return 0
    today = datetime.now(timezone.utc)
    bd = profile.birth_date
    return today.year - bd.year - ((today.month, today.day) < (bd.month, bd.day))


# ── Like ──────────────────────────────────────────────────────────────────────

@router.post("/likes", response_model=LikeResponse)
async def send_like(
    data: LikeRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Send a like (or super like) to another user.

    - Free users: 20 likes/day. Reset at midnight UTC.
    - If the receiver already liked the sender → creates a Match + Chat automatically.
    - Super likes require premium.
    """
    if data.receiver_id == current_user.id:
        raise HTTPException(400, "You cannot like yourself")

    profile = current_user.profile
    if not profile:
        raise HTTPException(400, "Set up your profile first")

    # ── Daily like limit for free users ──
    if not profile.is_premium:
        now = datetime.now(timezone.utc)
        if profile.likes_reset_at.date() < now.date():
            profile.likes_sent_today = 0
            profile.likes_reset_at = now

        if profile.likes_sent_today >= FREE_DAILY_LIKES:
            raise HTTPException(429, f"Daily like limit reached ({FREE_DAILY_LIKES}/day). Upgrade to Premium for unlimited likes.")

    # ── Super like requires premium ──
    if data.is_super and not profile.is_premium:
        raise HTTPException(403, "Super likes require a Premium subscription")

    # ── Check receiver exists ──
    receiver = await db.get(User, data.receiver_id)
    if not receiver or receiver.is_banned:
        raise HTTPException(404, "User not found")

    # ── Check not already liked ──
    existing = await db.execute(
        select(Like).where(Like.sender_id == current_user.id, Like.receiver_id == data.receiver_id)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(409, "Already liked this user")

    # ── Create like ──
    like = Like(sender_id=current_user.id, receiver_id=data.receiver_id, is_super=data.is_super)
    db.add(like)
    profile.likes_sent_today += 1

    # ── Check for mutual like (match!) ──
    mutual = await db.execute(
        select(Like).where(Like.sender_id == data.receiver_id, Like.receiver_id == current_user.id)
    )
    is_match = mutual.scalar_one_or_none() is not None
    match_id = None

    if is_match:
        # Canonical ordering (smaller ID first) prevents duplicate matches
        u1, u2 = sorted([current_user.id, data.receiver_id])
        match = Match(user1_id=u1, user2_id=u2)
        db.add(match)
        await db.flush()

        chat = Chat(match_id=match.id)
        db.add(chat)
        await db.flush()
        match_id = match.id

        # Notify both users
        notify_new_match(current_user.id, {"match_id": match.id})
        notify_new_match(data.receiver_id, {"match_id": match.id})

        # Email notifications (non-blocking)
        if receiver.profile:
            await send_match_notification(receiver.email, current_user.profile.name)

    return LikeResponse(liked=True, is_match=is_match, match_id=match_id)


# ── Matches ───────────────────────────────────────────────────────────────────

@router.get("/matches", tags=["Matches"])
async def get_matches(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all of the authenticated user's matches with chat info."""
    result = await db.execute(
        select(Match).where(
            or_(Match.user1_id == current_user.id, Match.user2_id == current_user.id)
        ).order_by(Match.created_at.desc())
    )
    matches = result.scalars().all()

    items = []
    for match in matches:
        other_id = match.user2_id if match.user1_id == current_user.id else match.user1_id
        other_user = await db.get(User, other_id)
        if not other_user or not other_user.profile:
            continue

        chat_id = match.chat.id if match.chat else None
        items.append({
            "match_id": match.id,
            "chat_id": chat_id,
            "user": {
                "id": other_user.id,
                "name": other_user.profile.name,
                "photo": other_user.profile.photos[0] if other_user.profile.photos else None,
                "last_active": other_user.last_active,
            },
            "matched_at": match.created_at,
        })

    total = len(items)
    start = (page - 1) * page_size
    return {
        "items": items[start:start + page_size],
        "total": total,
        "page": page,
        "has_next": start + page_size < total,
    }


# ── Block ─────────────────────────────────────────────────────────────────────

@router.post("/block/{user_id}", response_model=MessageOut)
async def block_user(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Block a user — removes them from feed, hides existing match."""
    if user_id == current_user.id:
        raise HTTPException(400, "You cannot block yourself")

    existing = await db.execute(
        select(Block).where(Block.blocker_id == current_user.id, Block.blocked_id == user_id)
    )
    if existing.scalar_one_or_none():
        return {"message": "User already blocked"}

    block = Block(blocker_id=current_user.id, blocked_id=user_id)
    db.add(block)
    return {"message": "User blocked"}
