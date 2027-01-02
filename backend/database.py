from pathlib import Path

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import declarative_base, sessionmaker

from config import BACKEND_DIR, get_settings
from loyalty.db import POSTGRES_POOL

settings = get_settings()

db_dir = BACKEND_DIR / "database"
db_dir.mkdir(parents=True, exist_ok=True)

if settings.database_url.startswith("sqlite"):
    options = {"connect_args": {"check_same_thread": False}}
else:
    options = POSTGRES_POOL

# The pooler can close an idle connection. Test each connection before use, so the
# next request does not fail.
engine = create_engine(settings.database_url, pool_pre_ping=True, **options)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def ensure_schema():
    with engine.begin() as connection:
        tables = inspect(engine).get_table_names()
        if "customers" in tables:
            columns = {column["name"] for column in inspect(engine).get_columns("customers")}
            if "email" not in columns:
                connection.execute(text("ALTER TABLE customers ADD COLUMN email VARCHAR(255)"))
        if "menu_items" in tables:
            columns = {column["name"] for column in inspect(engine).get_columns("menu_items")}
            additions = {
                "section": "VARCHAR(40) NOT NULL DEFAULT ''",
                "dietary": "VARCHAR(24) NOT NULL DEFAULT ''",
                "is_bestseller": "BOOLEAN NOT NULL DEFAULT false",
                "is_spicy": "BOOLEAN NOT NULL DEFAULT false",
                "price_on_request": "BOOLEAN NOT NULL DEFAULT false",
                "variants": "JSON NOT NULL DEFAULT '[]'",
            }
            for name, definition in additions.items():
                if name not in columns:
                    connection.execute(text(f"ALTER TABLE menu_items ADD COLUMN {name} {definition}"))


def protect_tables():
    """Close the website tables to the public web API of Supabase.

    That API can expose each table in the "public" schema. Row level security without
    a policy blocks its roles. The backend owns the tables, so it keeps full access.
    """
    if engine.dialect.name != "postgresql":
        return
    with engine.begin() as connection:
        open_tables = connection.scalars(
            text(
                "SELECT relname FROM pg_class WHERE relnamespace = 'public'::regnamespace"
                " AND relkind = 'r' AND NOT relrowsecurity"
            )
        ).all()
        for name in Base.metadata.tables:
            if name in open_tables:
                connection.execute(
                    text(f'ALTER TABLE public."{name}" ENABLE ROW LEVEL SECURITY')
                )


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
