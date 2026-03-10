"""
All database models in one place.
Run:  alembic revision --autogenerate -m "init"
      alembic upgrade head
"""
import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    String, Boolean, Integer, Float, DateTime,
    ForeignKey, Text, UniqueConstraint, Enum as SAEnum, JSON
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


def utcnow():
    return datetime.now(timezone.utc)


# ── User ──────────────────────────────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    is_banned: Mapped[bool] = mapped_column(Boolean, default=False)
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    last_active: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    # Relationships
    profile: Mapped["Profile"] = relationship("Profile", back_populates="user", uselist=False)
    sent_likes: Mapped[list["Like"]] = relationship("Like", foreign_keys="Like.sender_id", back_populates="sender")
    received_likes: Mapped[list["Like"]] = relationship("Like", foreign_keys="Like.receiver_id", back_populates="receiver")
    sent_messages: Mapped[list["Message"]] = relationship("Message", back_populates="sender")
    reports_filed: Mapped[list["Report"]] = relationship("Report", foreign_keys="Report.reporter_id", back_populates="reporter")
    reports_received: Mapped[list["Report"]] = relationship("Report", foreign_keys="Report.reported_id", back_populates="reported")
    blocks_sent: Mapped[list["Block"]] = relationship("Block", foreign_keys="Block.blocker_id", back_populates="blocker")


# ── Profile ───────────────────────────────────────────────────────────────────
class Profile(Base):
    __tablename__ = "profiles"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String, ForeignKey("users.id", ondelete="CASCADE"), unique=True)

    name: Mapped[str] = mapped_column(String(100), nullable=False)
    birth_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    gender: Mapped[str] = mapped_column(String(50), nullable=False)
    interested_in: Mapped[list] = mapped_column(JSON, default=list)
    bio: Mapped[str | None] = mapped_column(Text, nullable=True)
    looking_for: Mapped[str | None] = mapped_column(String(50), nullable=True)  # relationship/casual/friends
    photos: Mapped[list] = mapped_column(JSON, default=list)  # Cloudinary URLs
    interests: Mapped[list] = mapped_column(JSON, default=list)

    # Location
    location_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    lng: Mapped[float | None] = mapped_column(Float, nullable=True)

    # Discovery settings
    max_distance_km: Mapped[int] = mapped_column(Integer, default=50)
    min_age_pref: Mapped[int] = mapped_column(Integer, default=18)
    max_age_pref: Mapped[int] = mapped_column(Integer, default=99)
    is_visible: Mapped[bool] = mapped_column(Boolean, default=True)

    # Premium
    is_premium: Mapped[bool] = mapped_column(Boolean, default=False)
    likes_sent_today: Mapped[int] = mapped_column(Integer, default=0)
    likes_reset_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="profile")


# ── Like ──────────────────────────────────────────────────────────────────────
class Like(Base):
    __tablename__ = "likes"
    __table_args__ = (UniqueConstraint("sender_id", "receiver_id"),)

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    sender_id: Mapped[str] = mapped_column(String, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    receiver_id: Mapped[str] = mapped_column(String, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    is_super: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    sender: Mapped["User"] = relationship("User", foreign_keys=[sender_id], back_populates="sent_likes")
    receiver: Mapped["User"] = relationship("User", foreign_keys=[receiver_id], back_populates="received_likes")


# ── Match ─────────────────────────────────────────────────────────────────────
class Match(Base):
    __tablename__ = "matches"
    __table_args__ = (UniqueConstraint("user1_id", "user2_id"),)

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user1_id: Mapped[str] = mapped_column(String, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    user2_id: Mapped[str] = mapped_column(String, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    chat: Mapped["Chat"] = relationship("Chat", back_populates="match", uselist=False)


# ── Chat & Message ────────────────────────────────────────────────────────────
class Chat(Base):
    __tablename__ = "chats"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    match_id: Mapped[str] = mapped_column(String, ForeignKey("matches.id", ondelete="CASCADE"), unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    match: Mapped["Match"] = relationship("Match", back_populates="chat")
    messages: Mapped[list["Message"]] = relationship("Message", back_populates="chat", order_by="Message.created_at")


class Message(Base):
    __tablename__ = "messages"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    chat_id: Mapped[str] = mapped_column(String, ForeignKey("chats.id", ondelete="CASCADE"), index=True)
    sender_id: Mapped[str] = mapped_column(String, ForeignKey("users.id", ondelete="CASCADE"))
    content: Mapped[str] = mapped_column(Text, nullable=False)
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    chat: Mapped["Chat"] = relationship("Chat", back_populates="messages")
    sender: Mapped["User"] = relationship("User", back_populates="sent_messages")


# ── Block ─────────────────────────────────────────────────────────────────────
class Block(Base):
    __tablename__ = "blocks"
    __table_args__ = (UniqueConstraint("blocker_id", "blocked_id"),)

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    blocker_id: Mapped[str] = mapped_column(String, ForeignKey("users.id", ondelete="CASCADE"))
    blocked_id: Mapped[str] = mapped_column(String, ForeignKey("users.id", ondelete="CASCADE"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    blocker: Mapped["User"] = relationship("User", foreign_keys=[blocker_id], back_populates="blocks_sent")


# ── Report ────────────────────────────────────────────────────────────────────
class Report(Base):
    __tablename__ = "reports"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    reporter_id: Mapped[str] = mapped_column(String, ForeignKey("users.id", ondelete="CASCADE"))
    reported_id: Mapped[str] = mapped_column(String, ForeignKey("users.id", ondelete="CASCADE"))
    reason: Mapped[str] = mapped_column(String(100), nullable=False)
    details: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="pending")  # pending/reviewed/actioned/dismissed
    reviewed_by: Mapped[str | None] = mapped_column(String, ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    reporter: Mapped["User"] = relationship("User", foreign_keys=[reporter_id], back_populates="reports_filed")
    reported: Mapped["User"] = relationship("User", foreign_keys=[reported_id], back_populates="reports_received")
