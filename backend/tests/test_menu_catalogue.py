from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

from database import Base
from menu_catalogue import import_catalogue
from models import MenuItem, MenuRelease


def test_existing_menu_schema_keeps_previous_records(tmp_path, monkeypatch):
    import database

    engine = create_engine(f"sqlite:///{tmp_path / 'website.sqlite3'}")
    with engine.begin() as connection:
        connection.execute(
            text(
                "CREATE TABLE menu_items (id INTEGER PRIMARY KEY, name VARCHAR(120), "
                "description TEXT, price FLOAT, category VARCHAR(40), image_url TEXT, "
                "is_available BOOLEAN, sort_order INTEGER)"
            )
        )
        connection.execute(
            text(
                "INSERT INTO menu_items VALUES "
                "(1, 'Previous item', 'Previous description', 99, 'food', '', true, 0)"
            )
        )
    monkeypatch.setattr(database, "engine", engine)
    database.ensure_schema()
    database.ensure_schema()
    with Session(engine) as db:
        previous = db.get(MenuItem, 1)
        assert previous.name == "Previous item"
        assert previous.price == 99
        assert previous.is_available is True
        assert previous.variants == []
        assert previous.price_on_request is False
    engine.dispose()


def test_menu_import_preserves_history_and_admin_edits():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        old = MenuItem(name="Previous menu item", price=100, category="food")
        db.add(old)
        db.add(
            MenuItem(
                name="Canvas Painting",
                price=100,
                category="art",
                image_url="/uploads/existing-canvas.jpg",
            )
        )
        db.commit()
        old_id = old.id
        import_catalogue(db)
        assert db.get(MenuItem, old_id).is_available is False
        assert db.query(MenuItem).filter(MenuItem.is_available.is_(True)).count() == 67
        special = db.query(MenuItem).filter_by(name="Special Kit").one()
        assert special.price_on_request is True
        assert special.price == 0
        canvas = db.query(MenuItem).filter_by(name="Canvas Painting").one()
        assert canvas.image_url == "/uploads/existing-canvas.jpg"
        assert canvas.variants == [
            {"name": "Small", "price": 249},
            {"name": "Medium", "price": 299},
        ]
        canvas.description = "An administrator changed this text."
        db.commit()
        import_catalogue(db)
        assert canvas.description == "An administrator changed this text."
        assert db.query(MenuRelease).count() == 1
    engine.dispose()
