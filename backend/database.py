from pathlib import Path

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import declarative_base, sessionmaker

from config import BACKEND_DIR, get_settings

settings = get_settings()

db_dir = BACKEND_DIR / "database"
db_dir.mkdir(parents=True, exist_ok=True)

connect_args = {}
if settings.database_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(settings.database_url, connect_args=connect_args)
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


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
