from datetime import datetime, timezone
import io
import time
import pandas as pd
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.ml.predictor import ensure_ml_loaded, predict_eta
from app.models import Notification, SystemLog, Train
from app.schemas import DelayOverrideRequest, TrainSchema
from app.serializers import serialize_train

router = APIRouter(prefix="/api/admin", tags=["Admin Operations & ML Analytics"])

LEAKAGE_COLUMNS = {
    "actual_arrival_time",
    "future_station_delay",
    "final_delay_minutes",
}


def _parse_clock_to_minutes(clock_str: str) -> int:
    """Convert '08:35 AM' or '16:55' into minutes since midnight."""
    s = clock_str.strip().upper()
    is_pm = "PM" in s
    is_am = "AM" in s
    clean = s.replace("AM", "").replace("PM", "").strip()
    parts = clean.split(":")
    h = int(parts[0])
    m = int(parts[1]) if len(parts) > 1 else 0
    if is_pm and h != 12:
        h += 12
    elif is_am and h == 12:
        h = 0
    return (h * 60 + m) % 1440


@router.get("/overview")
def get_admin_overview(db: Session = Depends(get_db)):
    _, metrics = ensure_ml_loaded()
    trains = db.query(Train).all()
    unread_alerts = db.query(Notification).filter(Notification.read.is_(False)).count()
    logs = db.query(SystemLog).order_by(SystemLog.created_at.desc()).limit(25).all()

    on_time_count = sum(1 for t in trains if t.status == "on_time")
    on_time_pct = round((on_time_count / len(trains)) * 100, 1) if trains else 0.0

    gbr_metrics = next(
        (m for m in metrics["modelComparison"] if m["id"] == "gbr"),
        {"mae": 3.4},
    )

    return {
        "stats": {
            "activeTrains": len(trains),
            "onTimePercentage": on_time_pct,
            "avgPredictionErrorMin": gbr_metrics["mae"],
            "activeAlerts": unread_alerts,
        },
        "accuracyTrend": [
            {"hour": "04:00", "accuracy": 93.2, "avgDelay": 7.4},
            {"hour": "06:00", "accuracy": 91.8, "avgDelay": 9.1},
            {"hour": "08:00", "accuracy": 89.5, "avgDelay": 12.6},
            {"hour": "10:00", "accuracy": 91.0, "avgDelay": 10.8},
            {"hour": "12:00", "accuracy": 94.1, "avgDelay": 8.2},
            {"hour": "14:00", "accuracy": 94.8, "avgDelay": 6.9},
        ],
        "delayCauses": [
            {"cause": "Section Congestion", "count": 42},
            {"cause": "Weather / Fog", "count": 29},
            {"cause": "Signal / Track Maint.", "count": 18},
            {"cause": "Platform Hold", "count": 11},
        ],
        "modelComparison": metrics["modelComparison"],
        "featureImportance": metrics["featureImportance"],
        "seasonBreakdown": metrics["seasonBreakdown"],
        "trainTypeBreakdown": metrics["trainTypeBreakdown"],
        "delayPropagation": [
            {"station": "Vadodara (BRC)", "baselineDelay": 24, "mlDelay": 24},
            {"station": "Bharuch (BH)", "baselineDelay": 24, "mlDelay": 21},
            {"station": "Surat (ST)", "baselineDelay": 24, "mlDelay": 17},
            {"station": "Valsad (BL)", "baselineDelay": 24, "mlDelay": 14},
            {"station": "Borivali (BVI)", "baselineDelay": 24, "mlDelay": 10},
            {"station": "Mumbai (MMCT)", "baselineDelay": 24, "mlDelay": 8},
        ],
        "logs": [
            {
                "id": log.id,
                "timestamp": log.timestamp,
                "service": log.service,
                "event": log.event,
                "status": log.status,
            }
            for log in logs
        ],
    }


def _recompute_train_eta(train: Train, delay_minutes: int) -> None:
    dist_rem = max(20, train.total_distance_km - train.distance_covered_km)
    stops_rem = max(1, sum(1 for s in train.stops if s.state == "upcoming"))
    sched_mins = _parse_clock_to_minutes(train.scheduled_arrival)

    pred = predict_eta(
        scheduled_minutes=sched_mins,
        current_delay=delay_minutes,
        distance_remaining=dist_rem,
        stops_remaining=stops_rem,
        route_historical_delay=train.route_historical_delay,
        weather=train.weather_condition,
        congestion=train.congestion_level,
        season=train.season,
        train_type=train.train_type,
    )

    train.delay_minutes = delay_minutes
    train.baseline_eta = pred["baselineEta"]
    train.predicted_eta = pred["mlEta"]
    train.eta_range = f"{pred['rangeLow']} – {pred['rangeHigh']}"
    train.remaining_minutes = pred["predictedRemainingMinutes"]
    train.additional_delay_minutes = pred["additionalDelay"]
    train.status = pred["status"]
    train.updated_at = "Just now"


@router.post("/trains/{train_number}/recalculate", response_model=TrainSchema)
def recalculate_train_eta(train_number: str, db: Session = Depends(get_db)):
    train = (
        db.query(Train)
        .options(joinedload(Train.stops), joinedload(Train.coaches))
        .filter(Train.train_number == train_number)
        .first()
    )
    if not train:
        raise HTTPException(status_code=404, detail=f"Train {train_number} not found.")

    _recompute_train_eta(train, train.delay_minutes)
    now = datetime.now(timezone.utc)
    db.add(
        SystemLog(
            id=f"LOG-{int(time.time() * 1000)}",
            timestamp=now.strftime("%H:%M:%S"),
            service="ML Inference Engine",
            event=f"Recalculated ETA for {train.train_number} ({train.name}) -> {train.predicted_eta}.",
            status=train.status,
            created_at=now,
        )
    )
    db.commit()
    db.refresh(train)
    return serialize_train(train)


@router.post("/trains/{train_number}/override", response_model=TrainSchema)
def override_train_delay(
    train_number: str,
    payload: DelayOverrideRequest,
    db: Session = Depends(get_db),
):
    train = (
        db.query(Train)
        .options(joinedload(Train.stops), joinedload(Train.coaches))
        .filter(Train.train_number == train_number)
        .first()
    )
    if not train:
        raise HTTPException(status_code=404, detail=f"Train {train_number} not found.")

    _recompute_train_eta(train, payload.delayMinutes)
    now = datetime.now(timezone.utc)
    severity = "danger" if payload.delayMinutes > 25 else "warning"

    db.add(
        Notification(
            id=f"NTF-{int(time.time() * 1000)}",
            portal="passenger",
            title=f"Schedule Override: {train.train_number} {train.name}",
            message=f"Dispatcher updated delay to +{payload.delayMinutes} mins. Revised ETA: {train.predicted_eta}.",
            severity=severity,
            timestamp="Just now",
            read=False,
            created_at=now,
        )
    )
    db.add(
        SystemLog(
            id=f"LOG-{int(time.time() * 1000) + 1}",
            timestamp=now.strftime("%H:%M:%S"),
            service="Dispatcher Override",
            event=f"Manual delay override (+{payload.delayMinutes}m) applied to {train.train_number}.",
            status=train.status,
            created_at=now,
        )
    )
    db.commit()
    db.refresh(train)
    return serialize_train(train)


@router.post("/dataset/validate")
async def validate_dataset(file: UploadFile = File(...)):
    content = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(content))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid CSV file: {exc}") from exc

    headers = [str(c).strip() for c in df.columns]
    leakage_hits = [h for h in headers if h.lower() in LEAKAGE_COLUMNS]
    missing_count = int(df.isna().sum().sum())
    preview_rows = df.head(5).fillna("").astype(str).to_dict(orient="records")

    return {
        "fileName": file.filename or "uploaded.csv",
        "headers": headers,
        "rows": preview_rows,
        "totalRows": int(len(df)),
        "missingCount": missing_count,
        "leakageHits": leakage_hits,
    }
