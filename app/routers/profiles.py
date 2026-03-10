from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User, Profile
from app.schemas.schemas import (
    ProfileCreate, ProfileUpdate, ProfileResponse, PhotoUploadResponse, MessageOut
)
from app.services.upload_service import upload_profile_photo, delete_photo, MAX_PHOTOS_PER_USER

router = APIRouter(prefix="/api/profiles", tags=["Profiles"])


def _compute_age(birth_date: datetime) -> int:
    today = datetime.now(timezone.utc)
    return today.year - birth_date.year - (
        (today.month, today.day) < (birth_date.month, birth_date.day)
    )


def _profile_to_response(profile: Profile, user: User, distance_km: float | None = None) -> ProfileResponse:
    return ProfileResponse(
        id=profile.id,
        user_id=profile.user_id,
        name=profile.name,
        age=_compute_age(user.profile.user.profile.birth_date if hasattr(user, 'birth_date') else profile.user.birth_date if hasattr(profile.user, 'birth_date') else datetime(2000, 1, 1)),
        gender=profile.gender,
        interested_in=profile.interested_in,
        bio=profile.bio,
        looking_for=profile.looking_for,
        photos=profile.photos,
        interests=profile.interests,
        location_name=profile.location_name,
        distance_km=distance_km,
        is_premium=profile.is_premium,
        last_active=user.last_active,
    )


@router.post("", response_model=ProfileResponse, status_code=201)
async def create_profile(
    data: ProfileCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create the authenticated user's profile (one per user)."""
    if current_user.profile:
        raise HTTPException(409, "Profile already exists — use PATCH to update")

    profile = Profile(
        user_id=current_user.id,
        name=data.name,
        birth_date=current_user.created_at,  # birth_date stored on signup
        gender=data.gender,
        interested_in=data.interested_in,
        bio=data.bio,
        looking_for=data.looking_for,
        interests=data.interests,
        location_name=data.location_name,
        lat=data.lat,
        lng=data.lng,
        max_distance_km=data.max_distance_km,
        min_age_pref=data.min_age_pref,
        max_age_pref=data.max_age_pref,
    )
    db.add(profile)
    await db.flush()
    return _profile_to_response(profile, current_user)


@router.get("/me", response_model=ProfileResponse)
async def get_my_profile(current_user: User = Depends(get_current_user)):
    """Get the authenticated user's own profile."""
    if not current_user.profile:
        raise HTTPException(404, "Profile not set up yet")
    return _profile_to_response(current_user.profile, current_user)


@router.patch("/me", response_model=ProfileResponse)
async def update_profile(
    data: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update profile fields (partial update — only provided fields are changed)."""
    profile = current_user.profile
    if not profile:
        raise HTTPException(404, "Profile not found")

    for field, value in data.model_dump(exclude_none=True).items():
        setattr(profile, field, value)

    return _profile_to_response(profile, current_user)


@router.get("/{user_id}", response_model=ProfileResponse)
async def get_profile(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get another user's public profile."""
    result = await db.execute(
        select(User).where(User.id == user_id, User.is_banned == False)
    )
    user = result.scalar_one_or_none()

    if not user or not user.profile or not user.profile.is_visible:
        raise HTTPException(404, "Profile not found")

    return _profile_to_response(user.profile, user)


# ── Photo endpoints ───────────────────────────────────────────────────────────

@router.post("/me/photos", response_model=PhotoUploadResponse)
async def upload_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload a profile photo (max 6 per user). Runs content moderation."""
    profile = current_user.profile
    if not profile:
        raise HTTPException(404, "Create your profile first")

    if len(profile.photos) >= MAX_PHOTOS_PER_USER:
        raise HTTPException(400, f"Maximum {MAX_PHOTOS_PER_USER} photos allowed")

    result = await upload_profile_photo(file, current_user.id)
    profile.photos = [*profile.photos, result["url"]]

    return PhotoUploadResponse(**result)


@router.delete("/me/photos/{photo_index}", response_model=MessageOut)
async def delete_photo_by_index(
    photo_index: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Remove a photo by its index in the photos array."""
    profile = current_user.profile
    if not profile or photo_index >= len(profile.photos):
        raise HTTPException(404, "Photo not found")

    photos = list(profile.photos)
    photos.pop(photo_index)
    profile.photos = photos

    return {"message": "Photo deleted"}
