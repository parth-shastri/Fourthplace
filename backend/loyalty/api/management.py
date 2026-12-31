"""Administrator reports and staff accounts."""

from datetime import UTC, datetime, time, timedelta
from typing import Annotated, Any
from zoneinfo import ZoneInfo

from fastapi import APIRouter, HTTPException, Query, Request
from sqlalchemy import delete, func, select, text
from sqlalchemy.exc import IntegrityError

from loyalty.api.dependencies import Admin, Database
from loyalty.models import Card, Member, Reward, Staff, StaffSession, Transaction
from loyalty.schemas import StaffCreate, StaffManageOutput, StaffUpdate
from loyalty.security import hash_password

router = APIRouter(prefix="/api", tags=["Administration"])


@router.get("/analytics")
def analytics(
    request: Request,
    db: Database,
    admin: Admin,
    days: Annotated[int, Query(ge=7, le=90)] = 30,
) -> dict[str, Any]:
    zone = ZoneInfo(request.app.state.settings.timezone)
    today = datetime.now(zone).date()
    first = today - timedelta(days=days - 1)
    start = datetime.combine(first, time.min, tzinfo=zone).astimezone(UTC)
    end = datetime.combine(today + timedelta(days=1), time.min, tzinfo=zone).astimezone(
        UTC
    )
    previous_start = datetime.combine(
        first - timedelta(days=days), time.min, tzinfo=zone
    ).astimezone(UTC)
    rows = list(
        db.scalars(
            select(Transaction)
            .where(
                Transaction.created_at >= previous_start, Transaction.created_at < end
            )
            .order_by(Transaction.created_at)
        )
    )
    series = {
        (first + timedelta(days=offset)).isoformat(): {
            "date": (first + timedelta(days=offset)).isoformat(),
            "spend_minor": 0,
            "purchases": 0,
            "redemptions": 0,
            "points_earned": 0,
            "points_redeemed": 0,
            "new_members": 0,
        }
        for offset in range(days)
    }
    current = {
        "spend_minor": 0,
        "purchases": 0,
        "redemptions": 0,
        "points_earned": 0,
        "points_redeemed": 0,
    }
    previous = dict(current)
    member_totals: dict[str, dict[str, Any]] = {}
    reward_totals: dict[str, int] = {}
    for row in rows:
        stamp = (
            row.created_at.replace(tzinfo=UTC)
            if row.created_at.tzinfo is None
            else row.created_at
        )
        is_current = stamp >= start
        totals = current if is_current else previous
        entry = (
            series.get(stamp.astimezone(zone).date().isoformat())
            if is_current
            else None
        )
        increments = {
            "spend_minor": row.amount_minor,
            "purchases": int(row.kind == "purchase"),
            "redemptions": int(row.kind == "redemption"),
            "points_earned": max(0, row.points),
            "points_redeemed": max(0, -row.points),
        }
        for key, value in increments.items():
            totals[key] += value
            if entry is not None:
                entry[key] += value
        if is_current and row.kind == "purchase":
            record = member_totals.setdefault(
                row.member_id, {"spend_minor": 0, "visits": 0}
            )
            record["spend_minor"] += row.amount_minor
            record["visits"] += 1
        if is_current and row.reward_id:
            reward_totals[row.reward_id] = reward_totals.get(row.reward_id, 0) + 1
    for joined in db.scalars(
        select(Member.joined_at).where(
            Member.joined_at >= start, Member.joined_at < end
        )
    ):
        stamp = joined.replace(tzinfo=UTC) if joined.tzinfo is None else joined
        series[stamp.astimezone(zone).date().isoformat()]["new_members"] += 1
    names = dict(db.execute(select(Member.id, Member.name)).all())
    rewards = dict(db.execute(select(Reward.id, Reward.name)).all())
    current["active_members"] = len(member_totals)
    current["new_members"] = sum(row["new_members"] for row in series.values())
    current["average_purchase_minor"] = (
        round(current["spend_minor"] / current["purchases"])
        if current["purchases"]
        else 0
    )
    current["repeat_members"] = sum(
        record["visits"] > 1 for record in member_totals.values()
    )
    return {
        "days": days,
        "timezone": str(zone),
        "start_date": first.isoformat(),
        "end_date": today.isoformat(),
        "totals": current,
        "previous": previous,
        "series": list(series.values()),
        "members": db.scalar(select(func.count(Member.id))) or 0,
        "active_cards": db.scalar(
            select(func.count(Card.identifier)).where(Card.active.is_(True))
        )
        or 0,
        # PostgreSQL returns the sum of a BIGINT column as a decimal.
        "outstanding_points": int(
            db.scalar(select(func.coalesce(func.sum(Member.balance), 0))) or 0
        ),
        "top_members": [
            {"id": key, "name": names.get(key, "Member"), **values}
            for key, values in sorted(
                member_totals.items(),
                key=lambda item: item[1]["spend_minor"],
                reverse=True,
            )[:8]
        ],
        "reward_redemptions": [
            {"name": rewards.get(key, "Reward"), "count": value}
            for key, value in sorted(
                reward_totals.items(), key=lambda item: item[1], reverse=True
            )
        ],
    }


@router.get("/staff", response_model=list[StaffManageOutput])
def staff_accounts(db: Database, admin: Admin) -> list[Staff]:
    return list(db.scalars(select(Staff).order_by(Staff.name)))


@router.post("/staff", response_model=StaffManageOutput, status_code=201)
def create_staff(data: StaffCreate, db: Database, admin: Admin) -> Staff:
    row = Staff(
        username=data.username.casefold(),
        name=data.name,
        password_hash=hash_password(data.password),
        is_admin=data.is_admin,
    )
    db.add(row)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "This username is already in use") from exc
    return row


@router.put("/staff/{staff_id}", response_model=StaffManageOutput)
def update_staff(staff_id: str, data: StaffUpdate, db: Database, admin: Admin) -> Staff:
    actor_id = admin.id
    if staff_id == actor_id and (not data.active or not data.is_admin):
        raise HTTPException(422, "Keep your own administrator account active")
    if db.get_bind().dialect.name == "sqlite":
        db.rollback()
        db.execute(text("BEGIN IMMEDIATE"))
    administrators = list(
        db.scalars(
            select(Staff)
            .where(Staff.active.is_(True), Staff.is_admin.is_(True))
            .order_by(Staff.id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
    )
    if not any(row.id == actor_id for row in administrators):
        raise HTTPException(403, "Administrator access is no longer active")
    row = db.get(Staff, staff_id)
    if row is None:
        raise HTTPException(404, "Staff account not found")
    revoke_sessions = row.is_admin != data.is_admin or row.active != data.active
    row.name = data.name
    row.is_admin = data.is_admin
    row.active = data.active
    if revoke_sessions:
        db.execute(delete(StaffSession).where(StaffSession.staff_id == staff_id))
    db.commit()
    return row
