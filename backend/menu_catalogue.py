"""Import the supplied menu once without deleting previous menu entries."""

import json
from pathlib import Path

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from models import MenuItem, MenuRelease
from schemas import MenuItemIn

VERSION = "fourth-place-menu-2026-12-22"


def import_catalogue(db: Session) -> None:
    if db.get(MenuRelease, VERSION):
        return
    records = json.loads(Path(__file__).with_suffix(".json").read_text())
    records = [MenuItemIn.model_validate(row).model_dump() for row in records]
    db.query(MenuItem).update({MenuItem.is_available: False})
    for data in records:
        row = db.query(MenuItem).filter(MenuItem.name == data["name"]).first()
        if row is None:
            db.add(MenuItem(**data))
        else:
            for key, value in data.items():
                if key == "image_url" and not value and row.image_url:
                    continue
                setattr(row, key, value)
    db.add(MenuRelease(version=VERSION))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        if db.get(MenuRelease, VERSION) is None:
            raise
