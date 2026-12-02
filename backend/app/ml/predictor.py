import json
import joblib
import pandas as pd

from app.ml.train_models import (
    FEATURE_COLUMNS,
    METRICS_PATH,
    MODEL_PATH,
    train_and_save_models,
)

WEATHER_MAP = {
    "clear": "Clear",
    "light_rain": "Light Rain",
    "heavy_rain": "Heavy Rain",
    "dense_fog": "Dense Fog",
}

CONGESTION_MAP = {
    "low": "Low",
    "moderate": "Moderate",
    "high": "High",
}

SEASON_MAP = {
    "winter": "Winter",
    "summer": "Summer",
    "monsoon": "Monsoon",
}

SPEED_MAP = {
    "Vande Bharat": 115.0,
    "Rajdhani & Tejas": 102.0,
    "Shatabdi & Superfast": 88.0,
    "Mail / Express": 72.0,
}

_MODEL_CACHE = None
_METRICS_CACHE = None


def ensure_ml_loaded():
    """Load persisted GBR model and evaluation metrics, training them if missing."""
    global _MODEL_CACHE, _METRICS_CACHE
    if _MODEL_CACHE is None or _METRICS_CACHE is None:
        if not MODEL_PATH.exists() or not METRICS_PATH.exists():
            _METRICS_CACHE = train_and_save_models()
        else:
            _METRICS_CACHE = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
        _MODEL_CACHE = joblib.load(MODEL_PATH)
    return _MODEL_CACHE, _METRICS_CACHE


def format_clock(total_minutes: float) -> str:
    normalized = int(round(total_minutes)) % 1440
    h24 = normalized // 60
    m = normalized % 60
    period = "PM" if h24 >= 12 else "AM"
    h12 = 12 if h24 % 12 == 0 else h24 % 12
    return f"{h12:02d}:{m:02d} {period}"


def predict_eta(
    *,
    scheduled_minutes: int,
    current_delay: int,
    distance_remaining: int,
    stops_remaining: int,
    route_historical_delay: int,
    previous_station_delay: int | None = None,
    weather: str = "clear",
    congestion: str = "low",
    season: str = "winter",
    train_type: str = "Rajdhani & Tejas",
) -> dict:
    """Run live scikit-learn Gradient Boosting inference for ETA and tolerance window."""
    model, _ = ensure_ml_loaded()

    base_speed = SPEED_MAP.get(train_type, 95.0)
    sched_remaining = round((distance_remaining / base_speed) * 60.0 + stops_remaining * 3.0, 1)
    prev_delay = previous_station_delay if previous_station_delay is not None else max(0, current_delay - 2)

    weather_label = WEATHER_MAP.get(weather.lower(), "Clear")
    congestion_label = CONGESTION_MAP.get(congestion.lower(), "Low")
    season_label = SEASON_MAP.get(season.lower(), "Winter")

    features_df = pd.DataFrame(
        [
            {
                "Current_Delay_Minutes": float(current_delay),
                "Distance_Remaining_KM": float(distance_remaining),
                "Stops_Remaining": int(stops_remaining),
                "Route_Historical_Delay": float(route_historical_delay),
                "Previous_Station_Delay": float(prev_delay),
                "Scheduled_Remaining_Minutes": sched_remaining,
                "Weather_Condition": weather_label,
                "Route_Congestion": congestion_label,
                "Season": season_label,
                "Train_Type": train_type,
            }
        ],
        columns=FEATURE_COLUMNS,
    )

    predicted_remaining = max(8, int(round(float(model.predict(features_df)[0]))))
    baseline_remaining = max(8, int(round(sched_remaining + current_delay)))

    raw_delta = predicted_remaining - baseline_remaining
    max_recovery = min(18, max(2, current_delay // 2)) if current_delay > 0 else 0
    additional_delay = max(-max_recovery, min(35, raw_delta))
    total_expected_delay = max(0, current_delay + additional_delay)

    baseline_eta_mins = scheduled_minutes + current_delay
    ml_eta_mins = scheduled_minutes + total_expected_delay

    spread = max(3, int(round(4 + abs(additional_delay) * 0.35)))
    weather_penalty = {"Clear": -2, "Light Rain": 3, "Heavy Rain": 7, "Dense Fog": 12}[weather_label]
    congestion_penalty = {"Low": -2, "Moderate": 2, "High": 6}[congestion_label]
    hist_adjustment = int(round((route_historical_delay - 10) * 0.25))

    effective_delay = max(current_delay, total_expected_delay)
    status = (
        "critical_delay"
        if effective_delay > 25
        else "delayed"
        if effective_delay > 5
        else "on_time"
    )

    return {
        "scheduledEta": format_clock(scheduled_minutes),
        "baselineEta": format_clock(baseline_eta_mins),
        "mlEta": format_clock(ml_eta_mins),
        "rangeLow": format_clock(ml_eta_mins - spread),
        "rangeHigh": format_clock(ml_eta_mins + spread),
        "predictedRemainingMinutes": predicted_remaining,
        "baselineRemainingMinutes": baseline_remaining,
        "totalExpectedDelay": total_expected_delay,
        "additionalDelay": additional_delay,
        "weatherPenalty": weather_penalty,
        "congestionPenalty": congestion_penalty,
        "histAdjustment": hist_adjustment,
        "status": status,
        "modelUsed": "GradientBoostingRegressor (sklearn)",
    }
