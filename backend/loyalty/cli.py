"""Local server, isolated demo and staff account setup."""

import argparse
import getpass
from typing import Any

import uvicorn
from sqlalchemy import select

from loyalty.db import create_database, initialize_database
from loyalty.main import create_app
from loyalty.models import Staff
from loyalty.security import hash_password
from loyalty.settings import Settings


def create_staff(settings: Settings, *, admin: bool) -> None:
    username = input("Username: ").strip().casefold()
    name = input("Display name: ").strip()
    password = getpass.getpass("Password (at least 12 characters): ")
    confirm = getpass.getpass("Confirm password: ")
    if not username or len(username) > 80 or not name or len(name) > 100:
        raise SystemExit(
            "Use a username (1–80 characters) and a display name (1–100 characters)."
        )
    if len(password) < 12 or len(password) > 256 or password != confirm:
        raise SystemExit("Passwords must match and contain 12–256 characters.")
    engine, sessions = create_database(settings)
    initialize_database(
        engine,
        sessions,
        settings.business_name,
        settings.currency,
        settings.database_schema,
    )
    with sessions.begin() as db:
        if db.scalar(select(Staff).where(Staff.username == username)):
            raise SystemExit("That username is already registered.")
        first_staff = db.scalar(select(Staff.id).limit(1)) is None
        db.add(
            Staff(
                username=username,
                name=name,
                password_hash=hash_password(password),
                is_admin=admin or first_staff,
            )
        )
    engine.dispose()
    print("Staff account created. The first account is an administrator.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Fourth Place loyalty programme")
    commands = parser.add_subparsers(dest="command", required=True)
    for command in ("serve", "demo"):
        serve = commands.add_parser(command)
        serve.add_argument("--port", type=int, default=8000)
    staff = commands.add_parser("create-staff")
    staff.add_argument("--admin", action="store_true")
    args: Any = parser.parse_args()
    settings = Settings()
    if args.command == "create-staff":
        if settings.demo_mode:
            raise SystemExit("Use the real workspace when creating staff accounts.")
        create_staff(settings, admin=args.admin)
        return
    if args.command == "demo":
        settings = settings.model_copy(
            update={
                "database_url": "sqlite:///data/demo.sqlite3",
                "demo_mode": True,
                "cookie_secure": False,
                "allowed_hosts": ["localhost", "127.0.0.1"],
            }
        )
    elif settings.demo_mode:
        raise SystemExit("Use 'loyalty demo' to run an isolated demo.")
    uvicorn.run(create_app(settings), host="127.0.0.1", port=args.port)


if __name__ == "__main__":
    main()
