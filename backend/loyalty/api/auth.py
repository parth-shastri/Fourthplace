"""Staff sign-in, sign-out and session state."""

import secrets
import time
from typing import Any

from fastapi import APIRouter, HTTPException, Request, Response
from sqlalchemy import delete, select

from loyalty.api.dependencies import (
    COOKIE_NAME,
    CurrentSession,
    CurrentStaff,
    Database,
)
from loyalty.models import LoginAttempt, Staff, StaffSession
from loyalty.schemas import LoginInput, StaffOutput
from loyalty.security import hash_password, token_hash, verify_password

router = APIRouter(prefix="/api/auth", tags=["Staff"])
DUMMY_PASSWORD_HASH = hash_password(secrets.token_urlsafe(24))


def create_session(
    request: Request, response: Response, db: Database, staff: Staff
) -> dict[str, Any]:
    token = secrets.token_urlsafe(32)
    csrf = secrets.token_urlsafe(32)
    ttl = request.app.state.settings.session_hours * 3600
    previous = request.cookies.get(COOKIE_NAME)
    if previous:
        db.execute(delete(StaffSession).where(StaffSession.token_hash == token_hash(previous)))
    db.execute(delete(StaffSession).where(StaffSession.expires_at <= int(time.time())))
    db.add(
        StaffSession(
            token_hash=token_hash(token),
            staff_id=staff.id,
            csrf_token=csrf,
            expires_at=int(time.time()) + ttl,
        )
    )
    db.commit()
    response.set_cookie(
        COOKIE_NAME,
        token,
        httponly=True,
        secure=request.app.state.settings.cookie_secure,
        samesite="strict",
        max_age=ttl,
    )
    return {"staff": StaffOutput.model_validate(staff).model_dump(), "csrf_token": csrf}


@router.post("/login")
def login(data: LoginInput, request: Request, response: Response, db: Database) -> dict[str, Any]:
    username = data.username.casefold()
    key = token_hash(username)
    now = int(time.time())
    attempt = db.get(LoginAttempt, key)
    if attempt and attempt.locked_until > now:
        raise HTTPException(429, "Too many attempts. Try again in five minutes.")
    staff = db.scalar(select(Staff).where(Staff.username == username))
    valid = verify_password(data.password, staff.password_hash if staff else DUMMY_PASSWORD_HASH)
    if not staff or not valid or not staff.active:
        if attempt is None:
            attempt = LoginAttempt(key=key, failures=0, locked_until=0)
            db.add(attempt)
        if attempt.locked_until and attempt.locked_until <= now:
            attempt.failures = 0
            attempt.locked_until = 0
        attempt.failures += 1
        if attempt.failures >= 5:
            attempt.locked_until = now + 300
        db.commit()
        raise HTTPException(401, "Username or password is incorrect")
    if attempt:
        db.delete(attempt)
    return create_session(request, response, db, staff)


@router.post("/demo")
def demo_login(request: Request, response: Response, db: Database) -> dict[str, Any]:
    if not request.app.state.settings.demo_mode:
        raise HTTPException(404, "Not found")
    staff = db.scalar(select(Staff).where(Staff.username == "demo"))
    if staff is None:
        raise HTTPException(503, "Demo data has not been initialized")
    return create_session(request, response, db, staff)


@router.get("/session")
def session_state(staff: CurrentStaff, session: CurrentSession) -> dict[str, Any]:
    return {
        "staff": StaffOutput.model_validate(staff).model_dump(),
        "csrf_token": session.csrf_token,
    }


@router.post("/logout", status_code=204)
def logout(response: Response, db: Database, staff: CurrentStaff, session: CurrentSession) -> None:
    db.delete(session)
    db.commit()
    response.delete_cookie(COOKIE_NAME)
