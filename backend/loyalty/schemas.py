"""Validated inputs and typed API responses."""

import re
from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class Schema(BaseModel):
    model_config = ConfigDict(
        from_attributes=True, str_strip_whitespace=True, extra="forbid"
    )


class LoginInput(Schema):
    model_config = ConfigDict(str_strip_whitespace=False, extra="forbid")

    username: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=1, max_length=256)

    @field_validator("username")
    @classmethod
    def trim_username(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("A username is required")
        return value


class MemberInput(Schema):
    name: str = Field(min_length=1, max_length=100)
    phone: str = Field(min_length=7, max_length=24)
    notes: str = Field(default="", max_length=1000)
    card_identifier: str = Field(min_length=1, max_length=64)

    @field_validator("phone")
    @classmethod
    def normalize_phone(cls, value: str) -> str:
        phone = re.sub(r"[\s()\-]", "", value)
        if not re.fullmatch(r"\+[1-9][0-9]{6,14}", phone):
            raise ValueError("Include the country code, for example +91 98765 43210")
        return phone

    @field_validator("card_identifier")
    @classmethod
    def validate_card(cls, value: str) -> str:
        if not re.fullmatch(r"[A-Za-z0-9]{1,64}", value):
            raise ValueError("Card identifiers must contain only letters and digits")
        return value


class CardInput(Schema):
    identifier: str = Field(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9]+$")


class PurchaseInput(Schema):
    operation_id: UUID
    amount_minor: int = Field(strict=True, gt=0, le=100_000_000)
    receipt: str = Field(min_length=1, max_length=80)

    @field_validator("receipt")
    @classmethod
    def normalize_receipt(cls, value: str) -> str:
        value = value.upper()
        if len(value) > 80:
            raise ValueError(
                "Receipt numbers must fit within 80 characters after normalization"
            )
        return value


class RedemptionInput(Schema):
    operation_id: UUID
    reward_id: UUID


class ProgramInput(Schema):
    name: str = Field(min_length=1, max_length=100)
    currency: Literal["INR", "USD", "EUR", "GBP", "AED"] = "INR"
    point_label: str = Field(min_length=1, max_length=24)
    earn_mode: Literal["spend", "visit"]
    spend_step_minor: int = Field(strict=True, gt=0, le=100_000_000)
    points_per_step: int = Field(strict=True, gt=0, le=100_000)


class ProgramOutput(ProgramInput):
    configured: bool


class RewardInput(Schema):
    name: str = Field(min_length=1, max_length=100)
    description: str = Field(default="", max_length=240)
    cost: int = Field(strict=True, gt=0, le=100_000_000)
    active: bool = True


class RewardOutput(RewardInput):
    id: str


class MemberOutput(Schema):
    id: str
    name: str
    phone: str
    notes: str
    balance: int
    joined_at: datetime


class TransactionOutput(Schema):
    id: str
    member_id: str
    kind: str
    amount_minor: int
    points: int
    balance_after: int
    receipt: str | None
    description: str
    created_at: datetime


class StaffOutput(Schema):
    id: str
    name: str
    username: str
    is_admin: bool


class StaffCreate(Schema):
    model_config = ConfigDict(str_strip_whitespace=False, extra="forbid")
    username: str = Field(min_length=1, max_length=80, pattern=r"^[A-Za-z0-9._@+-]+$")
    name: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=12, max_length=256)
    is_admin: bool = False

    @field_validator("name", "username", mode="before")
    @classmethod
    def trim_staff_fields(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value


class StaffUpdate(Schema):
    name: str = Field(min_length=1, max_length=100)
    is_admin: bool
    active: bool


class StaffManageOutput(StaffOutput):
    active: bool
