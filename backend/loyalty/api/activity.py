"""The counter overview and paginated programme activity."""

from datetime import UTC, datetime, time, timedelta
from typing import Annotated, Any

from fastapi import APIRouter, Query

from loyalty import service
from loyalty.api.dependencies import BusinessZone, CurrentStaff, Database

router = APIRouter(prefix="/api", tags=["Activity"])


@router.get("/dashboard")
def overview(db: Database, staff: CurrentStaff, zone: BusinessZone) -> dict[str, Any]:
    today = datetime.now(zone).date()
    start = datetime.combine(today, time.min, tzinfo=zone).astimezone(UTC)
    end = datetime.combine(today + timedelta(days=1), time.min, tzinfo=zone).astimezone(UTC)
    return service.dashboard(db, start, end)


@router.get("/activity")
def activity(
    db: Database,
    staff: CurrentStaff,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[dict[str, Any]]:
    return service.activity(db, limit=limit, offset=offset)
