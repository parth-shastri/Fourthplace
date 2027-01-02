"""Connections, public access, and scheduled jobs for the hosted database.

Set TEST_POSTGRES_URL to an empty PostgreSQL database to run the access test.
"""

import os
from datetime import UTC, datetime

import pytest
from sqlalchemy import create_engine, text

import database
import main
import models  # noqa: F401 - registers the website tables
from loyalty.db import create_database
from loyalty.settings import Settings

POSTGRES_URL = os.environ.get("TEST_POSTGRES_URL", "")
SESSION_POOLER_LIMIT = 15


def test_two_servers_and_a_backup_fit_the_free_pooler():
    engine, _ = create_database(
        Settings(_env_file=None, database_url="postgresql://user@db.example/site")
    )
    one_pool = engine.pool.size() + engine.pool._max_overflow
    assert 2 * (2 * one_pool) + 1 <= SESSION_POOLER_LIMIT


def test_both_engines_replace_connections_that_the_pooler_closed():
    engine, _ = create_database(
        Settings(_env_file=None, database_url="postgresql://user@db.example/site")
    )
    assert engine.pool._pre_ping
    assert database.engine.pool._pre_ping


def test_jobs_run_at_startup():
    main.schedule_jobs()
    try:
        job = main.scheduler.get_job("fourthplace-jobs")
        assert job.next_run_time <= datetime.now(UTC)
    finally:
        main.scheduler.remove_job("fourthplace-jobs")


@pytest.mark.skipif(not POSTGRES_URL, reason="TEST_POSTGRES_URL is not set")
def test_every_website_table_is_closed_to_the_public_api(monkeypatch):
    engine = create_engine(POSTGRES_URL)
    monkeypatch.setattr(database, "engine", engine)
    try:
        database.Base.metadata.create_all(engine)
        database.protect_tables()
        with engine.connect() as connection:
            closed = set(
                connection.scalars(
                    text(
                        "SELECT relname FROM pg_class WHERE relrowsecurity"
                        " AND relnamespace = 'public'::regnamespace"
                    )
                )
            )
        assert set(database.Base.metadata.tables) <= closed
    finally:
        engine.dispose()
