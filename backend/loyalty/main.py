"""Application factory and the same-origin staff interface."""

import base64
import hashlib
import re
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy import select
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session
from starlette.middleware.trustedhost import TrustedHostMiddleware
from starlette.responses import RedirectResponse, Response

from loyalty.api import activity, auth, management, members, program
from loyalty.db import create_database, initialize_database
from loyalty.models import Program, Staff
from loyalty.security import hash_password
from loyalty.seed import seed_demo
from loyalty.service import LoyaltyError
from loyalty.settings import Settings

STATIC_DIR = Path(__file__).parent / "static"


def guide_content_policy() -> str:
    page = (STATIC_DIR / "guide.html").read_text()

    def hashes(tag: str) -> str:
        blocks = re.findall(rf"<{tag}\b[^>]*>(.*?)</{tag}>", page, re.DOTALL)
        return " ".join(
            f"'sha256-{base64.b64encode(hashlib.sha256(block.encode()).digest()).decode()}'"
            for block in blocks
        )

    return (
        f"default-src 'none'; script-src {hashes('script')}; style-src {hashes('style')}; "
        "img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'; "
        "frame-ancestors 'none'"
    )


def create_first_administrator(db: Session, settings: Settings) -> None:
    """Existing accounts stay unchanged, so a restart cannot reset a password."""
    if db.scalar(select(Staff.id).limit(1)) is not None:
        return
    username = settings.admin_username.strip()
    db.add(
        Staff(
            username=username.casefold(),
            name=username,
            password_hash=hash_password(settings.admin_password.get_secret_value()),
            is_admin=True,
        )
    )


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    if settings.demo_mode:
        url = make_url(settings.database_url)
        if (
            not url.drivername.startswith("sqlite")
            or Path(url.database or "").name != "demo.sqlite3"
        ):
            raise ValueError(
                "Demo mode requires a separate SQLite database named demo.sqlite3"
            )
    engine, sessions = create_database(settings)

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        initialize_database(
            engine,
            sessions,
            settings.business_name,
            settings.currency,
            settings.database_schema,
        )
        if settings.demo_mode:
            with sessions() as db:
                seed_demo(db, settings.timezone)
        elif settings.admin_password.get_secret_value():
            with sessions.begin() as db:
                create_first_administrator(db, settings)
        yield
        engine.dispose()

    app = FastAPI(
        title="Loyalty API",
        version="0.1.0",
        lifespan=lifespan,
        docs_url=None,
        redoc_url=None,
    )
    app.state.settings = settings
    app.state.sessions = sessions
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.allowed_hosts)

    @app.middleware("http")
    async def response_policy(request: Request, call_next: Any) -> Response:
        if request.method not in {"GET", "HEAD", "OPTIONS"}:
            origin = request.headers.get("origin")
            try:
                parsed_origin = urlsplit(origin) if origin else None
            except ValueError:
                return JSONResponse(
                    {"detail": "Invalid request origin"}, status_code=403
                )
            if (
                parsed_origin
                and origin not in settings.allowed_origins
                and (
                    parsed_origin.netloc != request.headers.get("host")
                    or parsed_origin.scheme != request.url.scheme
                )
            ):
                return JSONResponse(
                    {"detail": "Cross-origin changes are not allowed"}, status_code=403
                )
        response: Response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "same-origin"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers.setdefault(
            "Content-Security-Policy",
            (
                "default-src 'self'; script-src 'self'; "
                "style-src 'self' https://fonts.googleapis.com; "
                "font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; "
                "connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
            ),
        )
        local_path = request.url.path.removeprefix(request.scope.get("root_path", ""))
        if local_path.startswith("/api/") or local_path == "/":
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.exception_handler(LoyaltyError)
    async def loyalty_error(request: Request, exc: LoyaltyError) -> JSONResponse:
        return JSONResponse(status_code=exc.status_code, content={"detail": str(exc)})

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.get("/api/bootstrap")
    def bootstrap() -> dict[str, Any]:
        with sessions() as db:
            program = db.get(Program, 1)
            return {
                "business_name": settings.business_name,
                "demo_mode": settings.demo_mode,
                "timezone": settings.timezone,
                "has_staff": db.scalar(select(Staff.id).limit(1)) is not None,
                "currency": program.currency if program else settings.currency,
                "point_label": program.point_label if program else "points",
            }

    for router in (
        auth.router,
        members.router,
        program.router,
        activity.router,
        management.router,
    ):
        app.include_router(router)

    @app.get("/", include_in_schema=False)
    def staff_interface() -> RedirectResponse:
        return RedirectResponse("/staff", status_code=307)

    @app.get("/guide", include_in_schema=False)
    def system_guide() -> FileResponse:
        return FileResponse(
            STATIC_DIR / "guide.html",
            headers={"Content-Security-Policy": guide_content_policy()},
        )

    return app
