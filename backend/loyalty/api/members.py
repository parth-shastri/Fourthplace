"""Card lookup, enrollment and member transactions."""

from typing import Annotated, Any

from fastapi import APIRouter, Query
from sqlalchemy import or_, select

from loyalty import service
from loyalty.api.dependencies import CurrentStaff, Database
from loyalty.models import Card, Member
from loyalty.schemas import (
    CardInput,
    MemberInput,
    MemberOutput,
    PurchaseInput,
    RedemptionInput,
    TransactionOutput,
)

router = APIRouter(prefix="/api/members", tags=["Members"])


@router.get("", response_model=list[MemberOutput])
def list_members(
    db: Database,
    staff: CurrentStaff,
    q: Annotated[str, Query(max_length=100)] = "",
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[Member]:
    query = select(Member).order_by(Member.joined_at.desc()).limit(limit).offset(offset)
    if q.strip():
        term = q.strip().replace("%", "\\%").replace("_", "\\_")
        query = query.where(
            or_(Member.name.ilike(f"%{term}%", escape="\\"), Member.phone.contains(term))
        )
    return list(db.scalars(query))


@router.post("", status_code=201, response_model=MemberOutput)
def register(data: MemberInput, db: Database, staff: CurrentStaff) -> Member:
    return service.register_member(db, data)


@router.get("/card/{identifier}")
def lookup_card(identifier: str, db: Database, staff: CurrentStaff) -> dict[str, Any]:
    card = db.get(Card, identifier)
    if card is None:
        raise service.LoyaltyError("This card has not been registered", 404)
    if not card.active:
        raise service.LoyaltyError("This card has been retired. Ask for the replacement card.", 410)
    return service.member_details(db, service.get_member(db, card.member_id))


@router.get("/{member_id}")
def member_profile(member_id: str, db: Database, staff: CurrentStaff) -> dict[str, Any]:
    return service.member_details(db, service.get_member(db, member_id))


@router.get("/{member_id}/activity")
def member_activity(
    member_id: str,
    db: Database,
    staff: CurrentStaff,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[dict[str, Any]]:
    service.get_member(db, member_id)
    return service.activity(db, member_id=member_id, limit=limit, offset=offset)


@router.post("/{member_id}/card", status_code=204)
def change_card(member_id: str, data: CardInput, db: Database, staff: CurrentStaff) -> None:
    service.replace_card(db, service.get_member(db, member_id), data.identifier)


@router.post("/{member_id}/purchases", response_model=TransactionOutput)
def purchase(member_id: str, data: PurchaseInput, db: Database, staff: CurrentStaff) -> Any:
    return service.record_purchase(db, member_id, staff, data)


@router.post("/{member_id}/redemptions", response_model=TransactionOutput)
def redeem(member_id: str, data: RedemptionInput, db: Database, staff: CurrentStaff) -> Any:
    return service.redeem_reward(db, member_id, staff, data)
