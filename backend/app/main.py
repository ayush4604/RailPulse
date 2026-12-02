from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.ml.predictor import ensure_ml_loaded
from app.routers import admin, notifications, predict, stations, trains
from app.import_real_data import import_real_datasets
from app.services.real_catalog import get_catalog


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite schema, import real Sep 2024 corridor data, and load ML model."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        import_real_datasets(db, reset=False)
    finally:
        db.close()
    ensure_ml_loaded()
    get_catalog()
    yield


app = FastAPI(title=settings.app_name, version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(trains.router)
app.include_router(stations.router)
app.include_router(notifications.router)
app.include_router(predict.router)
app.include_router(admin.router)


@app.get("/", tags=["Health"])
@app.get("/api", tags=["Health"])
def api_root():
    return {
        "status": "ok",
        "service": settings.app_name,
        "docs": "/docs",
        "endpoints": [
            "/api/health",
            "/api/trains",
            "/api/stations",
            "/api/notifications",
            "/api/predict",
            "/api/admin/overview",
        ],
    }


@app.get("/api/health", tags=["Health"])
def health_check():
    _, metrics = ensure_ml_loaded()
    return {
        "status": "ok",
        "service": settings.app_name,
        "modelReady": True,
        "modelsEvaluated": len(metrics.get("modelComparison", [])),
    }
