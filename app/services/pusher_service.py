import logging
import pusher
from fastapi import HTTPException
from app.core.config import settings

logger = logging.getLogger(__name__)
_client = None
_warned = False


def _get_client():
    global _client, _warned
    if _client is not None:
        return _client
    if not all([settings.PUSHER_APP_ID, settings.PUSHER_KEY, settings.PUSHER_SECRET, settings.PUSHER_CLUSTER]):
        if not _warned:
            logger.warning("Pusher not configured. Set PUSHER_* env vars to enable real-time events.")
            _warned = True
        return None
    _client = pusher.Pusher(
        app_id=settings.PUSHER_APP_ID,
        key=settings.PUSHER_KEY,
        secret=settings.PUSHER_SECRET,
        cluster=settings.PUSHER_CLUSTER,
        ssl=True,
    )
    return _client


def notify_new_message(chat_id: str, message: dict):
    """Push a new message event to both users in the chat."""
    client = _get_client()
    if client:
        client.trigger(f"chat-{chat_id}", "new-message", message)


def notify_new_match(user_id: str, match: dict):
    """Notify a user they have a new match."""
    client = _get_client()
    if client:
        client.trigger(f"user-{user_id}", "new-match", match)


def notify_message_read(chat_id: str, message_id: str):
    """Tell the sender their message was read."""
    client = _get_client()
    if client:
        client.trigger(f"chat-{chat_id}", "message-read", {"message_id": message_id})


def auth_pusher_channel(socket_id: str, channel_name: str, user_id: str) -> dict:
    """
    Authenticates private Pusher channels.
    Call from POST /api/pusher/auth
    """
    client = _get_client()
    if not client:
        raise HTTPException(status_code=503, detail="Pusher not configured")
    return client.authenticate(
        channel=channel_name,
        socket_id=socket_id,
        custom_data={"user_id": user_id},
    )
