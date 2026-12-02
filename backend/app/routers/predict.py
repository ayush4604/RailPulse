from fastapi import APIRouter
from app.ml.predictor import predict_eta
from app.schemas import PredictRequest, PredictResponse

router = APIRouter(prefix="/api", tags=["ML Prediction"])


@router.post("/predict", response_model=PredictResponse)
def run_eta_prediction(payload: PredictRequest):
    return predict_eta(
        scheduled_minutes=payload.scheduledMinutes,
        current_delay=payload.currentDelay,
        distance_remaining=payload.distanceRemaining,
        stops_remaining=payload.stopsRemaining,
        route_historical_delay=payload.routeHistoricalDelay,
        previous_station_delay=payload.previousStationDelay,
        weather=payload.weather,
        congestion=payload.congestion,
        season=payload.season,
        train_type=payload.trainType,
    )
