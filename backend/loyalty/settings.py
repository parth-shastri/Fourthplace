"""Deployment settings. Programme rules live in the database."""

import os
from typing import Literal, Self
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="LOYALTY_", env_file=".env", extra="ignore"
    )

    database_url: str = "sqlite:///data/loyalty.sqlite3"
    # PostgreSQL only. A private schema keeps these tables apart from the website.
    database_schema: str = Field(default="loyalty", pattern=r"^[a-z_][a-z0-9_]*$")
    website_database_url: str = Field(default="", validation_alias="DATABASE_URL")
    business_name: str = "Fourth Place"
    currency: Literal["INR", "USD", "EUR", "GBP", "AED"] = "INR"
    timezone: str = "Asia/Kolkata"
    cookie_secure: bool = False
    allowed_hosts: list[str] = ["localhost", "127.0.0.1"]
    # Websites that forward staff requests to this server, for example
    # "https://www.example.com". The host of this server is always allowed.
    allowed_origins: list[str] = []
    session_hours: int = Field(default=12, ge=1, le=72)
    demo_mode: bool = False

    @model_validator(mode="after")
    def choose_database(self) -> Self:
        """Share the PostgreSQL server of the website unless a URL is set."""
        shared = self.website_database_url
        if "database_url" not in self.model_fields_set and shared.startswith(
            "postgres"
        ):
            self.database_url = shared
        if self.database_url.startswith("postgres://"):
            self.database_url = self.database_url.replace(
                "postgres://", "postgresql://", 1
            )
        # Render clears local files on each restart, and member balances with them.
        temporary = self.database_url.startswith("sqlite:///data/")
        if os.environ.get("RENDER") and temporary and not self.demo_mode:
            raise ValueError("Set LOYALTY_DATABASE_URL to a durable database on Render")
        return self

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, value: str) -> str:
        try:
            ZoneInfo(value)
        except ZoneInfoNotFoundError as exc:
            raise ValueError("Use a valid IANA timezone") from exc
        return value
