from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail
from app.core.config import settings
import logging

logger = logging.getLogger(__name__)


async def send_verification_email(email: str, token: str):
    verify_url = f"{settings.FRONTEND_URL}/verify-email?token={token}"
    html = f"""
    <div style="font-family:sans-serif;max-width:480px;margin:auto">
      <h2>Verify your email</h2>
      <p>Welcome to {settings.APP_NAME}! Click below to verify your email address.</p>
      <a href="{verify_url}"
         style="display:inline-block;padding:12px 24px;background:#c94f6a;
                color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
        Verify Email
      </a>
      <p style="color:#888;font-size:12px;margin-top:20px">
        This link expires in 24 hours. If you didn't sign up, ignore this email.
      </p>
    </div>
    """
    await _send(email, f"Verify your {settings.APP_NAME} account", html)


async def send_match_notification(email: str, matched_name: str):
    html = f"""
    <div style="font-family:sans-serif;max-width:480px;margin:auto">
      <h2>💕 You matched with {matched_name}!</h2>
      <p>Log in to start a conversation.</p>
      <a href="{settings.FRONTEND_URL}/matches"
         style="display:inline-block;padding:12px 24px;background:#c94f6a;
                color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
        View Match
      </a>
    </div>
    """
    await _send(email, f"New match on {settings.APP_NAME}!", html)


async def send_new_message_notification(email: str, sender_name: str):
    html = f"""
    <div style="font-family:sans-serif;max-width:480px;margin:auto">
      <h2>💬 New message from {sender_name}</h2>
      <a href="{settings.FRONTEND_URL}/messages"
         style="display:inline-block;padding:12px 24px;background:#c94f6a;
                color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
        Reply
      </a>
    </div>
    """
    await _send(email, f"{sender_name} sent you a message", html)


async def _send(to_email: str, subject: str, html_content: str):
    try:
        message = Mail(
            from_email=settings.FROM_EMAIL,
            to_emails=to_email,
            subject=subject,
            html_content=html_content,
        )
        sg = SendGridAPIClient(settings.SENDGRID_API_KEY)
        sg.send(message)
    except Exception as e:
        # Log but don't crash — email is non-critical
        logger.error(f"Failed to send email to {to_email}: {e}")
