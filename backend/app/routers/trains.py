import re
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import PnrRecord, Train
from app.schemas import PnrResponse, TrainSchema
from app.serializers import serialize_train
from app.services.live_rail_provider import fetch_live_pnr_from_rapidapi
from app.services.real_catalog import build_train_payload, search_all_trains

router = APIRouter(prefix="/api", tags=["Trains & PNR"])


@router.get("/trains", response_model=list[TrainSchema])
def list_trains(q: str = Query(default=""), db: Session = Depends(get_db)):
    trains = (
        db.query(Train)
        .options(joinedload(Train.stops), joinedload(Train.coaches))
        .all()
    )
    query = q.strip().lower()
    if not query:
        return [serialize_train(t) for t in trains]

    matched_by_num: dict[str, dict] = {}
    for t in trains:
        haystack = " ".join(
            [
                t.train_number,
                t.name,
                t.origin_code,
                t.origin_name,
                t.destination_code,
                t.destination_name,
                t.current_station,
            ]
        ).lower()
        if query in haystack or any(
            query in s.code.lower() or query in s.name.lower() for s in t.stops
        ):
            matched_by_num[t.train_number] = serialize_train(t)

    # Expand search across ALL 3,892 trains in train_routes_Sep2024.csv
    for item in search_all_trains(query, limit=30):
        if item["trainNumber"] not in matched_by_num:
            matched_by_num[item["trainNumber"]] = item

    return list(matched_by_num.values())


@router.get("/trains/{train_number}", response_model=TrainSchema)
def get_train(train_number: str, db: Session = Depends(get_db)):
    train = (
        db.query(Train)
        .options(joinedload(Train.stops), joinedload(Train.coaches))
        .filter(Train.train_number == train_number)
        .first()
    )
    if train:
        return serialize_train(train)

    dynamic_train = build_train_payload(train_number)
    if dynamic_train:
        return dynamic_train

    raise HTTPException(status_code=404, detail=f"Train {train_number} not found.")


@router.get("/pnr/{pnr}", response_model=PnrResponse)
def lookup_pnr(pnr: str, db: Session = Depends(get_db)):
    digits = re.sub(r"\D", "", pnr)
    if len(digits) != 10:
        raise HTTPException(
            status_code=400, detail="Please enter a valid 10-digit PNR number."
        )

    live_pnr = fetch_live_pnr_from_rapidapi(digits)
    if live_pnr:
        return {
            "pnr": f"{digits[:3]}-{digits[3:]}",
            "trainNumber": str(live_pnr.get("trainNumber", "12952")),
            "passengerName": str(live_pnr.get("passengerName", "Passenger")),
            "coach": str(live_pnr.get("coach", "N/A")),
            "seat": str(live_pnr.get("seat", "N/A")),
            "boarding": str(live_pnr.get("boardingPoint", "Origin")),
            "destination": str(live_pnr.get("destinationStation", "Destination")),
            "status": str(live_pnr.get("bookingStatus", "CNF")),
        }

    record = db.query(PnrRecord).filter(PnrRecord.pnr_digits == digits).first()
    if record:
        return {
            "pnr": record.pnr_formatted,
            "trainNumber": record.train_number,
            "passengerName": record.passenger_name,
            "coach": record.coach,
            "seat": record.seat,
            "boarding": record.boarding,
            "destination": record.destination,
            "status": record.status,
        }

    return {
        "pnr": f"{digits[:3]}-{digits[3:]}",
        "trainNumber": "12952",
        "passengerName": "Passenger",
        "coach": "B2",
        "seat": "31 (Lower)",
        "boarding": "New Delhi (NDLS)",
        "destination": "Mumbai Central (MMCT)",
        "status": "CNF",
    }
