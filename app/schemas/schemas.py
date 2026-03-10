"""
Pydantic schemas — request validation and response serialisation.
"""
from __future__ import annotations
from datetime import datetime, date
from typing import Optional
from pydantic import BaseModel, EmailStr, field_validator, model_validator
import re


# ── Auth ──────────────────────────────────────────────────────────────────────
class SignupRequest(BaseModel):
    email: EmailStr
    password: str
    birth_date: date  # YYYY-MM-DD — used to enforce 18+

    @field_validator("password")
    @classmethod
    def password_strength(cls, v):
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        if len(v.encode("utf-8")) > 72:
            raise ValueError("Password must be 72 bytes or less")
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain an uppercase letter")
        if not re.search(r"\d", v):
            raise ValueError("Password must contain a number")
        return v

    @field_validator("birth_date")
    @classmethod
    def must_be_adult(cls, v):
        from datetime import date as d
        today = d.today()
        age = today.year - v.year - ((today.month, today.day) < (v.month, v.day))
        if age < 18:
            raise ValueError("You must be 18 or older to use this service")
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str


class VerifyEmailRequest(BaseModel):
    token: str


# ── Profile ───────────────────────────────────────────────────────────────────
class ProfileCreate(BaseModel):
    name: str
    gender: str
    interested_in: list[str]
    bio: Optional[str] = None
    looking_for: Optional[str] = None
    interests: list[str] = []
    location_name: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    max_distance_km: int = 50
    min_age_pref: int = 18
    max_age_pref: int = 99

    @field_validator("name")
    @classmethod
    def name_length(cls, v):
        if len(v.strip()) < 2:
            raise ValueError("Name must be at least 2 characters")
        return v.strip()

    @field_validator("interested_in")
    @classmethod
    def valid_interests(cls, v):
        allowed = {"men", "women", "everyone", "non-binary"}
        for item in v:
            if item not in allowed:
                raise ValueError(f"Invalid gender preference: {item}")
        return v


class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    bio: Optional[str] = None
    looking_for: Optional[str] = None
    interested_in: Optional[list[str]] = None
    interests: Optional[list[str]] = None
    location_name: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    max_distance_km: Optional[int] = None
    min_age_pref: Optional[int] = None
    max_age_pref: Optional[int] = None
    is_visible: Optional[bool] = None


class ProfileResponse(BaseModel):
    id: str
    user_id: str
    name: str
    age: int  # computed from birth_date
    gender: str
    interested_in: list[str]
    bio: Optional[str]
    looking_for: Optional[str]
    photos: list[str]
    interests: list[str]
    location_name: Optional[str]
    distance_km: Optional[float] = None  # only in discovery feed
    is_premium: bool
    last_active: datetime

    model_config = {"from_attributes": True}


# ── Discovery ─────────────────────────────────────────────────────────────────
class DiscoveryFilters(BaseModel):
    min_age: int = 18
    max_age: int = 99
    max_distance_km: int = 50
    interests: list[str] = []


# ── Likes & Matches ───────────────────────────────────────────────────────────
class LikeRequest(BaseModel):
    receiver_id: str
    is_super: bool = False


class LikeResponse(BaseModel):
    liked: bool
    is_match: bool
    match_id: Optional[str] = None


class MatchResponse(BaseModel):
    id: str
    matched_user: ProfileResponse
    created_at: datetime
    chat_id: Optional[str] = None

    model_config = {"from_attributes": True}


# ── Messaging ─────────────────────────────────────────────────────────────────
class SendMessageRequest(BaseModel):
    content: str

    @field_validator("content")
    @classmethod
    def content_not_empty(cls, v):
        v = v.strip()
        if not v:
            raise ValueError("Message cannot be empty")
        if len(v) > 2000:
            raise ValueError("Message too long (max 2000 chars)")
        return v


class MessageResponse(BaseModel):
    id: str
    chat_id: str
    sender_id: str
    content: str
    read_at: Optional[datetime]
    created_at: datetime

    model_config = {"from_attributes": True}


class ChatResponse(BaseModel):
    id: str
    match_id: str
    other_user: ProfileResponse
    last_message: Optional[MessageResponse]
    unread_count: int

    model_config = {"from_attributes": True}


# ── Reports ───────────────────────────────────────────────────────────────────
class ReportRequest(BaseModel):
    reported_id: str
    reason: str
    details: Optional[str] = None

    @field_validator("reason")
    @classmethod
    def valid_reason(cls, v):
        allowed = {"harassment", "fake_profile", "spam", "explicit_content", "underage", "other"}
        if v not in allowed:
            raise ValueError(f"Invalid reason. Choose from: {allowed}")
        return v


class ReportResponse(BaseModel):
    id: str
    reported_id: str
    reason: str
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Photo Upload ──────────────────────────────────────────────────────────────
class PhotoUploadResponse(BaseModel):
    url: str
    public_id: str


# ── Admin ─────────────────────────────────────────────────────────────────────
class AdminReportResponse(BaseModel):
    id: str
    reporter_id: str
    reported_id: str
    reason: str
    details: Optional[str]
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class BanRequest(BaseModel):
    reason: str


class AdminUserResponse(BaseModel):
    id: str
    email: str
    is_verified: bool
    is_banned: bool
    is_admin: bool
    created_at: datetime
    last_active: datetime

    model_config = {"from_attributes": True}


# ── Generic ───────────────────────────────────────────────────────────────────
class MessageOut(BaseModel):
    message: str


class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    has_next: bool
