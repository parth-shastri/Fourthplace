"""Card lookup, enrollment and member transactions."""

from datetime import datetime
from typing import Annotated, Any

from fastapi import APIRouter, Query
from sqlalchemy import or_, select

from loyalty import service
from loyalty.api.dependencies import BusinessZone, CurrentStaff, Database
from loyalty.models import Card, Member
from loyalty.schemas import (
    BirthdayInput,
    CardInput,
    MemberInput,
    MemberOutput,
    PurchaseInput,
    PurchaseOutput,
    QuoteInput,
    QuoteOutput,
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
    return service.register_member(db, staff, data)


@router.get("/card/{identifier}")
def lookup_card(
    identifier: str, db: Database, staff: CurrentStaff, zone: BusinessZone
) -> dict[str, Any]:
    card = db.get(Card, identifier)
    if card is None:
        raise service.LoyaltyError("This card has not been registered", 404)
    if not card.active:
        raise service.LoyaltyError("This card has been retired. Ask for the replacement card.", 410)
    member = service.get_member(db, card.member_id)
    return service.member_details(db, member, datetime.now(zone).date())


@router.get("/{member_id}")
def member_profile(
    member_id: str, db: Database, staff: CurrentStaff, zone: BusinessZone
) -> dict[str, Any]:
    member = service.get_member(db, member_id)
    return service.member_details(db, member, datetime.now(zone).date())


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


@router.put("/{member_id}/birthday", status_code=204)
def change_birthday(member_id: str, data: BirthdayInput, db: Database, staff: CurrentStaff) -> None:
    service.get_member(db, member_id).birthday = data.birthday
    db.commit()


@router.post("/{member_id}/quote", response_model=QuoteOutput)
def quote(
    member_id: str, data: QuoteInput, db: Database, staff: CurrentStaff, zone: BusinessZone
) -> Any:
    return service.quote_purchase(db, member_id, data, zone)


@router.post("/{member_id}/purchases", response_model=PurchaseOutput)
def purchase(
    member_id: str, data: PurchaseInput, db: Database, staff: CurrentStaff, zone: BusinessZone
) -> Any:
    return service.purchase_result(db, service.record_purchase(db, member_id, staff, data, zone))


@router.post("/{member_id}/redemptions", response_model=TransactionOutput)
def redeem(member_id: str, data: RedemptionInput, db: Database, staff: CurrentStaff) -> Any:
    return service.redeem_reward(db, member_id, staff, data)
