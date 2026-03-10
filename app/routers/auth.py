from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.config import settings
from app.core.security import (
    hash_password, verify_password,
    create_access_token, create_refresh_token,
    create_email_token, decode_token,
    get_current_user,
)
from app.models.user import User
from app.schemas.schemas import (
    SignupRequest, LoginRequest, TokenResponse,
    RefreshRequest, VerifyEmailRequest, MessageOut,
)
from app.services.email_service import send_verification_email

router = APIRouter(prefix="/api/auth", tags=["Auth"])


@router.post("/signup", response_model=MessageOut, status_code=201)
async def signup(data: SignupRequest, db: AsyncSession = Depends(get_db)):
    """
    Register a new user.
    - Validates 18+ age gate
    - Sends verification email
    - Password is bcrypt-hashed before storage
    """
    # Check email not already taken
    existing = await db.execute(select(User).where(User.email == data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Email already registered")

    # In development (or without SendGrid), auto-verify to avoid blocking login.
    auto_verify = settings.ENVIRONMENT == "development" or not settings.SENDGRID_API_KEY
    user = User(
        email=data.email,
        hashed_password=hash_password(data.password),
        is_verified=auto_verify,
    )
    db.add(user)
    await db.flush()  # get user.id before commit

    # Send verification email only when configured
    if not auto_verify:
        token = create_email_token(data.email)
        await send_verification_email(data.email, token)

    if auto_verify:
        return {"message": "Account created. Email verification skipped in development."}
    return {"message": "Account created. Please check your email to verify your account."}


@router.post("/verify-email", response_model=MessageOut)
async def verify_email(data: VerifyEmailRequest, db: AsyncSession = Depends(get_db)):
    """Confirm email address using the token from the verification email."""
    payload = decode_token(data.token)
    if payload.get("type") != "email_verify":
        raise HTTPException(400, "Invalid token type")

    email = payload.get("sub")
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(404, "User not found")
    if user.is_verified:
        return {"message": "Email already verified"}

    user.is_verified = True
    return {"message": "Email verified successfully. You can now log in."}


@router.post("/login", response_model=TokenResponse)
async def login(data: LoginRequest, db: AsyncSession = Depends(get_db)):
    """
    Authenticate and return access + refresh tokens.
    Access token expires in 60 minutes.
    Refresh token expires in 30 days.
    """
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()

    # Generic error — don't reveal whether email exists
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    if user.is_banned:
        raise HTTPException(403, "Your account has been suspended")

    if not user.is_verified and settings.ENVIRONMENT != "development":
        raise HTTPException(403, "Please verify your email before logging in")

    return TokenResponse(
        access_token=create_access_token(user.id),
        refresh_token=create_refresh_token(user.id),
    )


@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(data: RefreshRequest, db: AsyncSession = Depends(get_db)):
    """Exchange a valid refresh token for a new access + refresh token pair."""
    payload = decode_token(data.refresh_token)
    if payload.get("type") != "refresh":
        raise HTTPException(401, "Invalid token type")

    user_id = payload.get("sub")
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()

    if not user or user.is_banned:
        raise HTTPException(401, "Invalid token")

    return TokenResponse(
        access_token=create_access_token(user.id),
        refresh_token=create_refresh_token(user.id),
    )


@router.delete("/account", response_model=MessageOut)
async def delete_account(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Permanently delete the authenticated user's account and all their data.
    GDPR Article 17 — Right to erasure.
    """
    await db.delete(current_user)
    return {"message": "Account permanently deleted."}
