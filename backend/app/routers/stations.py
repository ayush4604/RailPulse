from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Station
from app.serializers import serialize_station
from app.services.live_rail_provider import fetch_weather_batch
from app.services.real_catalog import (
    find_nearest_indian_station,
    search_all_stations,
    suggest_stations,
)

router = APIRouter(prefix="/api", tags=["Stations"])


@router.get("/stations/suggest")
def get_station_suggestions(q: str = Query(default=""), limit: int = Query(default=8, ge=1, le=20)):
    return suggest_stations(q, limit=limit)


@router.get("/stations/nearest")
def get_nearest_station(
    lat: float = Query(...),
    lon: float = Query(...),
):
    return find_nearest_indian_station(lat, lon)


@router.get("/stations")
def list_stations(q: str = Query(default=""), db: Session = Depends(get_db)):
    stations = db.query(Station).all()
    query = q.strip().lower()

    if not query:
        results = [serialize_station(st) for st in stations]
    else:
        matched_by_code: dict[str, dict] = {}
        for st in stations:
            if (
                query in st.code.lower()
                or query in st.name.lower()
                or query in st.zone.lower()
            ):
                matched_by_code[st.code] = serialize_station(st)

        for item in search_all_stations(query, limit=8):
            if item["code"] not in matched_by_code:
                matched_by_code[item["code"]] = item

        results = list(matched_by_code.values())

    coords = [(r["coordinates"][0], r["coordinates"][1]) for r in results]
    weathers = fetch_weather_batch(coords)
    for item, live_w in zip(results, weathers):
        if live_w:
            item["weather"] = live_w

    return results
