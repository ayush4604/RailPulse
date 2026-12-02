from typing import Any, Optional
from pydantic import BaseModel, Field


class StationRef(BaseModel):
    code: str
    name: str


class TrainStopSchema(BaseModel):
    code: str
    name: str
    platform: str
    distanceKm: int
    scheduled: str
    actualOrEta: str
    relativeNote: Optional[str] = None
    haltMins: int = 0
    state: str
    statusText: str
    isMajor: bool = True
    coordinates: Optional[list[float]] = None


class TrainCoachSchema(BaseModel):
    id: str
    classType: str
    occupancy: int
    vacant: int
    isUserCoach: bool = False
    note: str


class TrainSchema(BaseModel):
    id: str
    trainNumber: str
    name: str
    type: str
    runsDaily: bool
    origin: StationRef
    destination: StationRef
    departureTime: str
    duration: str
    currentStation: str
    nextStation: str
    nextStationPlatform: str
    nextStationEta: str
    nextStationEtaMins: int
    nextStationDistanceKm: int
    scheduledArrival: str
    baselineEta: str
    predictedEta: str
    etaRange: str
    remainingMinutes: int
    delayMinutes: int
    additionalDelayMinutes: int
    platform: str
    status: str
    speedKmph: int
    distanceCoveredKm: int
    totalDistanceKm: int
    confidence: int
    lastStationCrossed: str
    coordinates: list[float]
    updatedAt: str
    etaExplanation: Optional[dict[str, Any]] = None
    stops: list[TrainStopSchema] = []
    coaches: list[TrainCoachSchema] = []


class PnrResponse(BaseModel):
    pnr: str
    trainNumber: str
    passengerName: str
    coach: str
    seat: str
    boarding: str
    destination: str
    status: str


class NotificationCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    message: str = Field(min_length=2, max_length=600)
    severity: str = "warning"
    portal: str = "passenger"


class NotificationSchema(BaseModel):
    id: str
    portal: str
    title: str
    message: str
    severity: str
    timestamp: str
    read: bool


class DelayOverrideRequest(BaseModel):
    delayMinutes: int = Field(ge=0, le=360)


class PredictRequest(BaseModel):
    trainNumber: str = "12901"
    scheduledMinutes: int = Field(default=1140, ge=0, le=1439)
    currentDelay: int = Field(default=32, ge=0, le=360)
    distanceRemaining: int = Field(default=240, ge=10, le=2500)
    stopsRemaining: int = Field(default=4, ge=0, le=40)
    routeHistoricalDelay: int = Field(default=18, ge=0, le=120)
    previousStationDelay: Optional[int] = Field(default=None, ge=0, le=360)
    weather: str = "heavy_rain"
    congestion: str = "high"
    season: str = "monsoon"
    trainType: str = "Rajdhani & Tejas"


class PredictResponse(BaseModel):
    scheduledEta: str
    baselineEta: str
    mlEta: str
    rangeLow: str
    rangeHigh: str
    predictedRemainingMinutes: int
    baselineRemainingMinutes: int
    totalExpectedDelay: int
    additionalDelay: int
    weatherPenalty: int
    congestionPenalty: int
    histAdjustment: int
    status: str
    modelUsed: str
