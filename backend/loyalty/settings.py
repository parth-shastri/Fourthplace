"""Deployment settings. Programme rules live in the database."""

from typing import Literal
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="LOYALTY_", env_file=".env", extra="ignore")

    database_url: str = "sqlite:///data/loyalty.sqlite3"
    business_name: str = "Fourth Place"
    currency: Literal["INR", "USD", "EUR", "GBP", "AED"] = "INR"
    timezone: str = "Asia/Kolkata"
    cookie_secure: bool = False
    allowed_hosts: list[str] = ["localhost", "127.0.0.1"]
    session_hours: int = Field(default=12, ge=1, le=72)
    demo_mode: bool = False

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, value: str) -> str:
        try:
            ZoneInfo(value)
        except ZoneInfoNotFoundError as exc:
            raise ValueError("Use a valid IANA timezone") from exc
        return value
