"""Import the current menu without creating accounts or deleting history."""

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from database import Base, SessionLocal, engine, ensure_schema  # noqa: E402
from menu_catalogue import import_catalogue  # noqa: E402


def seed():
    Base.metadata.create_all(bind=engine)
    ensure_schema()
    with SessionLocal() as db:
        import_catalogue(db)
    print("The current menu is ready. Existing account and transaction data stays unchanged.")


if __name__ == "__main__":
    seed()
