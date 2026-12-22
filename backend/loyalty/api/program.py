"""Configurable earning rules and reward catalogue."""

from fastapi import APIRouter
from sqlalchemy import select

from loyalty import service
from loyalty.api.dependencies import Admin, CurrentStaff, Database
from loyalty.models import Program, Reward
from loyalty.schemas import ProgramInput, ProgramOutput, RewardInput, RewardOutput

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
