"""Database and staff dependencies shared by API routes."""

import secrets
import time
from collections.abc import Iterator
from typing import Annotated
from zoneinfo import ZoneInfo

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from loyalty.models import Staff, StaffSession
from loyalty.security import token_hash

COOKIE_NAME = "loyalty_session"


def get_db(request: Request) -> Iterator[Session]:
    with request.app.state.sessions() as db:
        yield db


Database = Annotated[Session, Depends(get_db)]


def get_zone(request: Request) -> ZoneInfo:
    return ZoneInfo(request.app.state.settings.timezone)


BusinessZone = Annotated[ZoneInfo, Depends(get_zone)]


def get_session(request: Request, db: Database) -> StaffSession:
    token = request.cookies.get(COOKIE_NAME)
    session = db.get(StaffSession, token_hash(token)) if token else None
    if session is None or session.expires_at <= int(time.time()):
        raise HTTPException(401, "Sign in to continue")
    if request.method not in {"GET", "HEAD", "OPTIONS"}:
        csrf = request.headers.get("X-CSRF-Token", "")
        if not secrets.compare_digest(csrf, session.csrf_token):
            raise HTTPException(403, "Session verification failed. Refresh and try again.")
    return session


CurrentSession = Annotated[StaffSession, Depends(get_session)]


def get_staff(db: Database, session: CurrentSession) -> Staff:
    staff = db.get(Staff, session.staff_id)
    if staff is None or not staff.active:
        raise HTTPException(401, "Staff account is no longer active")
    return staff


CurrentStaff = Annotated[Staff, Depends(get_staff)]


def get_admin(staff: CurrentStaff) -> Staff:
    if not staff.is_admin:
        raise HTTPException(403, "Programme settings require an administrator")
    return staff


Admin = Annotated[Staff, Depends(get_admin)]
