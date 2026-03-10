from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.core.security import get_current_user, get_current_admin
from app.models.user import User, Report, Block
from app.schemas.schemas import ReportRequest, ReportResponse, BanRequest, MessageOut

router = APIRouter(tags=["Reports & Admin"])


# ── User-facing: Report ───────────────────────────────────────────────────────

@router.post("/api/reports", response_model=ReportResponse, status_code=201)
async def report_user(
    data: ReportRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Report another user for violating community guidelines.
    Also automatically blocks them from the reporter's feed.
    """
    if data.reported_id == current_user.id:
        raise HTTPException(400, "You cannot report yourself")

    reported = await db.get(User, data.reported_id)
    if not reported:
        raise HTTPException(404, "User not found")

    # Check not already reported recently (prevent spam)
    existing = await db.execute(
        select(Report).where(
            Report.reporter_id == current_user.id,
            Report.reported_id == data.reported_id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(409, "You have already reported this user")

    report = Report(
        reporter_id=current_user.id,
        reported_id=data.reported_id,
        reason=data.reason,
        details=data.details,
    )
    db.add(report)

    # Auto-block the reported user
    block_exists = await db.execute(
        select(Block).where(Block.blocker_id == current_user.id, Block.blocked_id == data.reported_id)
    )
    if not block_exists.scalar_one_or_none():
        db.add(Block(blocker_id=current_user.id, blocked_id=data.reported_id))

    return ReportResponse(
        id=report.id,
        reported_id=report.reported_id,
        reason=report.reason,
        status=report.status,
        created_at=report.created_at,
    )


# ── Admin: Reports Queue ──────────────────────────────────────────────────────

@router.get("/api/admin/reports")
async def list_reports(
    status: str = Query("pending", regex="^(pending|reviewed|actioned|dismissed)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: list reports filtered by status."""
    total_result = await db.execute(
        select(func.count(Report.id)).where(Report.status == status)
    )
    total = total_result.scalar() or 0

    result = await db.execute(
        select(Report)
        .where(Report.status == status)
        .order_by(Report.created_at.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    reports = result.scalars().all()

    return {
        "reports": [
            {
                "id": r.id,
                "reporter_id": r.reporter_id,
                "reported_id": r.reported_id,
                "reason": r.reason,
                "details": r.details,
                "status": r.status,
                "created_at": r.created_at,
            }
            for r in reports
        ],
        "total": total,
        "page": page,
        "has_next": total > page * page_size,
    }


@router.patch("/api/admin/reports/{report_id}")
async def review_report(
    report_id: str,
    new_status: str,
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: update a report's status (reviewed / actioned / dismissed)."""
    allowed = {"reviewed", "actioned", "dismissed"}
    if new_status not in allowed:
        raise HTTPException(400, f"Status must be one of: {allowed}")

    report = await db.get(Report, report_id)
    if not report:
        raise HTTPException(404, "Report not found")

    report.status = new_status
    report.reviewed_by = admin.id
    report.reviewed_at = datetime.now(timezone.utc)

    return {"message": f"Report marked as {new_status}"}


# ── Admin: Ban / Unban ────────────────────────────────────────────────────────

@router.post("/api/admin/users/{user_id}/ban", response_model=MessageOut)
async def ban_user(
    user_id: str,
    data: BanRequest,
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: permanently ban a user account."""
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")
    if user.is_admin:
        raise HTTPException(403, "Cannot ban an admin account")

    user.is_banned = True
    # In production: log the ban reason to an audit table
    return {"message": f"User {user_id} has been banned"}


@router.post("/api/admin/users/{user_id}/unban", response_model=MessageOut)
async def unban_user(
    user_id: str,
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: lift a ban from a user account."""
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(404, "User not found")

    user.is_banned = False
    return {"message": f"User {user_id} has been unbanned"}


# ── Admin: User list ──────────────────────────────────────────────────────────

@router.get("/api/admin/users")
async def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    search: str = Query(None),
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: list all users with optional email search."""
    query = select(User)
    if search:
        query = query.where(User.email.ilike(f"%{search}%"))
    query = query.order_by(User.created_at.desc()).offset((page - 1) * page_size).limit(page_size)

    result = await db.execute(query)
    users = result.scalars().all()

    return {
        "users": [
            {
                "id": u.id,
                "email": u.email,
                "is_verified": u.is_verified,
                "is_banned": u.is_banned,
                "is_admin": u.is_admin,
                "created_at": u.created_at,
                "last_active": u.last_active,
            }
            for u in users
        ],
        "page": page,
    }


# ── Admin: Stats ──────────────────────────────────────────────────────────────

@router.get("/api/admin/stats")
async def get_stats(
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: high-level platform statistics."""
    total_users = (await db.execute(select(func.count(User.id)))).scalar()
    verified_users = (await db.execute(select(func.count(User.id)).where(User.is_verified == True))).scalar()
    banned_users = (await db.execute(select(func.count(User.id)).where(User.is_banned == True))).scalar()
    pending_reports = (await db.execute(select(func.count(Report.id)).where(Report.status == "pending"))).scalar()

    return {
        "total_users": total_users,
        "verified_users": verified_users,
        "banned_users": banned_users,
        "pending_reports": pending_reports,
    }
