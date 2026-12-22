"""Database setup and request-scoped sessions."""

from pathlib import Path
from typing import Any

from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, create_engine, event
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session, sessionmaker

from loyalty.models import Program
from loyalty.settings import Settings


def create_database(settings: Settings) -> tuple[Engine, sessionmaker[Session]]:
    url = make_url(settings.database_url)
    if url.drivername.startswith("sqlite") and url.database and url.database != ":memory:":
        Path(url.database).parent.mkdir(parents=True, exist_ok=True)

    options: dict[str, Any] = {}
    if url.drivername.startswith("sqlite"):
        options["connect_args"] = {"check_same_thread": False, "timeout": 10}
    engine = create_engine(settings.database_url, **options)
    if engine.dialect.name == "sqlite":

        @event.listens_for(engine, "connect")
        def set_sqlite_options(connection: Any, record: Any) -> None:
            cursor = connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return engine, sessionmaker(bind=engine, expire_on_commit=False)


def initialize_database(
    engine: Engine, sessions: sessionmaker[Session], name: str, currency: str = "INR"
) -> None:
    config = Config()
    config.set_main_option("script_location", str(Path(__file__).parent / "migrations"))
    with engine.begin() as connection:
        config.attributes["connection"] = connection
        command.upgrade(config, "head")
    with sessions.begin() as db:
        if db.get(Program, 1) is None:
            db.add(Program(id=1, name=name, currency=currency))
