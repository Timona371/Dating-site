import cloudinary
import cloudinary.uploader
from fastapi import UploadFile, HTTPException
from PIL import Image
import io
from app.core.config import settings

# Configure Cloudinary
cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET,
)

MAX_FILE_SIZE_MB = 10
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_PHOTOS_PER_USER = 6


async def upload_profile_photo(file: UploadFile, user_id: str) -> dict:
    """
    Validates, moderates, and uploads a profile photo to Cloudinary.
    Returns {"url": ..., "public_id": ...}
    """
    # ── Validate file type ──
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(400, "Only JPEG, PNG, and WebP images are allowed")

    content = await file.read()

    # ── Validate file size ──
    if len(content) > MAX_FILE_SIZE_MB * 1024 * 1024:
        raise HTTPException(400, f"Image must be under {MAX_FILE_SIZE_MB}MB")

    # ── Validate it's actually an image ──
    try:
        img = Image.open(io.BytesIO(content))
        img.verify()
    except Exception:
        raise HTTPException(400, "Invalid image file")

    # ── Upload to Cloudinary with moderation ──
    try:
        result = cloudinary.uploader.upload(
            content,
            folder=f"dating_app/profiles/{user_id}",
            transformation=[
                {"width": 800, "height": 800, "crop": "fill", "gravity": "face"},
                {"quality": "auto:good"},
                {"fetch_format": "auto"},
            ],
            # Cloudinary's built-in moderation (detects explicit content)
            moderation="aws_rek",
        )
    except Exception as e:
        raise HTTPException(500, f"Photo upload failed: {str(e)}")

    # ── Check moderation result ──
    if result.get("moderation") and result["moderation"][0].get("status") == "rejected":
        # Delete the rejected upload
        cloudinary.uploader.destroy(result["public_id"])
        raise HTTPException(422, "Image was rejected by content moderation")

    return {
        "url": result["secure_url"],
        "public_id": result["public_id"],
    }


async def delete_photo(public_id: str):
    """Remove a photo from Cloudinary."""
    try:
        cloudinary.uploader.destroy(public_id)
    except Exception:
        pass  # Non-critical — log in production
