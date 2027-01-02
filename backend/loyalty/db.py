"""Database setup and request-scoped sessions."""

from pathlib import Path
from typing import Any

from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, create_engine, event, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session, sessionmaker

from loyalty.models import Program
from loyalty.settings import Settings

# Supabase Free accepts 15 connections through its session pooler. The website and
# loyalty each have a pool, and two servers overlap during a deployment. Keep one
# server at 6 connections, so that both servers and a backup fit.
POSTGRES_POOL: dict[str, Any] = {"pool_size": 2, "max_overflow": 1}


def create_database(settings: Settings) -> tuple[Engine, sessionmaker[Session]]:
    url = make_url(settings.database_url)
    if (
        url.drivername.startswith("sqlite")
        and url.database
        and url.database != ":memory:"
    ):
        Path(url.database).parent.mkdir(parents=True, exist_ok=True)

    # The pooler can close an idle connection. Test each connection before use, so
    # the next purchase does not fail.
    options: dict[str, Any] = {"pool_pre_ping": True}
    if url.drivername.startswith("sqlite"):
        options["connect_args"] = {"check_same_thread": False, "timeout": 10}
    else:
        options.update(POSTGRES_POOL)
    engine = create_engine(settings.database_url, **options)
    if engine.dialect.name == "sqlite":

        @event.listens_for(engine, "connect")
        def set_sqlite_options(connection: Any, record: Any) -> None:
            cursor = connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    elif engine.dialect.name == "postgresql":
        # Set the schema in each transaction. A shared connection pooler does not
        # keep session settings.
        @event.listens_for(engine, "begin")
        def use_schema(connection: Any) -> None:
            connection.exec_driver_sql(
                f'SET LOCAL search_path TO "{settings.database_schema}"'
            )

    return engine, sessionmaker(bind=engine, expire_on_commit=False)


def initialize_database(
    engine: Engine,
    sessions: sessionmaker[Session],
    name: str,
    currency: str = "INR",
    schema: str = "loyalty",
) -> None:
    config = Config()
    config.set_main_option("script_location", str(Path(__file__).parent / "migrations"))
    with engine.begin() as connection:
        if engine.dialect.name == "postgresql":
            connection.execute(text(f'CREATE SCHEMA IF NOT EXISTS "{schema}"'))
        config.attributes["connection"] = connection
        command.upgrade(config, "head")
    with sessions.begin() as db:
        if db.get(Program, 1) is None:
            db.add(Program(id=1, name=name, currency=currency))
