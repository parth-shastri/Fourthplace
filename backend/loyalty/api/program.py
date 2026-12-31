"""Configurable earning rules, coupons and reward catalogue."""

from fastapi import APIRouter
from sqlalchemy import select

from loyalty import service
from loyalty.api.dependencies import Admin, CurrentStaff, Database
from loyalty.models import Coupon, EarningRule, Program, Reward
from loyalty.schemas import (
    CouponInput,
    CouponOutput,
    GrantInput,
    ProgramInput,
    ProgramOutput,
    RewardInput,
    RewardOutput,
    RuleInput,
    RuleOutput,
)

router = APIRouter(prefix="/api", tags=["Programme"])


@router.get("/program", response_model=ProgramOutput)
def program(db: Database, staff: CurrentStaff) -> Program:
    return service.get_program(db)


@router.put("/program", response_model=ProgramOutput)
def configure_program(data: ProgramInput, db: Database, admin: Admin) -> Program:
    record = service.get_program(db)
    if data.currency != record.currency:
        raise service.LoyaltyError(
            "Currency is fixed for this deployment to preserve money history", 422
        )
    for field, value in data.model_dump().items():
        setattr(record, field, value)
    record.configured = True
    db.commit()
    return record


@router.get("/rewards", response_model=list[RewardOutput])
def rewards(db: Database, staff: CurrentStaff) -> list[Reward]:
    return list(db.scalars(select(Reward).order_by(Reward.cost, Reward.name)))


@router.post("/rewards", status_code=201, response_model=RewardOutput)
def add_reward(data: RewardInput, db: Database, admin: Admin) -> Reward:
    reward = Reward(**data.model_dump())
    db.add(reward)
    db.commit()
    return reward


@router.put("/rewards/{reward_id}", response_model=RewardOutput)
def edit_reward(reward_id: str, data: RewardInput, db: Database, admin: Admin) -> Reward:
    reward = db.get(Reward, reward_id)
    if reward is None:
        raise service.LoyaltyError("Reward not found", 404)
    for field, value in data.model_dump().items():
        setattr(reward, field, value)
    db.commit()
    return reward


@router.get("/rules", response_model=list[RuleOutput])
def rules(db: Database, staff: CurrentStaff) -> list[EarningRule]:
    return list(db.scalars(select(EarningRule).order_by(EarningRule.created_at, EarningRule.id)))


@router.post("/rules", status_code=201, response_model=RuleOutput)
def add_rule(data: RuleInput, db: Database, admin: Admin) -> EarningRule:
    return service.save_rule(db, data)


@router.put("/rules/{rule_id}", response_model=RuleOutput)
def edit_rule(rule_id: str, data: RuleInput, db: Database, admin: Admin) -> EarningRule:
    rule = db.get(EarningRule, rule_id)
    if rule is None:
        raise service.LoyaltyError("Earning rule not found", 404)
    return service.save_rule(db, data, rule)


@router.get("/coupons", response_model=list[CouponOutput])
def coupons(db: Database, admin: Admin) -> list[Coupon]:
    return list(db.scalars(select(Coupon).order_by(Coupon.active.desc(), Coupon.name)))


@router.post("/coupons", status_code=201, response_model=CouponOutput)
def add_coupon(data: CouponInput, db: Database, admin: Admin) -> Coupon:
    return service.save_coupon(db, data)


@router.put("/coupons/{coupon_id}", response_model=CouponOutput)
def edit_coupon(coupon_id: str, data: CouponInput, db: Database, admin: Admin) -> Coupon:
    return service.save_coupon(db, data, service.get_coupon(db, coupon_id))


@router.post("/coupons/{coupon_id}/grants", status_code=204)
def give_coupon(coupon_id: str, data: GrantInput, db: Database, admin: Admin) -> None:
    service.grant_coupon(db, coupon_id, str(data.member_id), admin)
