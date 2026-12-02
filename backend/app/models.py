from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from app.database import Base


class Train(Base):
    __tablename__ = "trains"

    id = Column(String, primary_key=True, index=True)
    train_number = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    train_type = Column(String, nullable=False)
    runs_daily = Column(Boolean, default=True)

    origin_code = Column(String, nullable=False)
    origin_name = Column(String, nullable=False)
    destination_code = Column(String, nullable=False)
    destination_name = Column(String, nullable=False)

    departure_time = Column(String, nullable=False)
    duration = Column(String, nullable=False)
    current_station = Column(String, nullable=False)
    next_station = Column(String, nullable=False)
    next_station_platform = Column(String, nullable=False)
    next_station_eta = Column(String, nullable=False)
    next_station_eta_mins = Column(Integer, default=15)
    next_station_distance_km = Column(Integer, default=20)

    scheduled_arrival = Column(String, nullable=False)
    baseline_eta = Column(String, nullable=False)
    predicted_eta = Column(String, nullable=False)
    eta_range = Column(String, nullable=False)
    remaining_minutes = Column(Integer, default=120)
    delay_minutes = Column(Integer, default=0)
    additional_delay_minutes = Column(Integer, default=0)

    platform = Column(String, default="1")
    status = Column(String, default="on_time")
    speed_kmph = Column(Integer, default=100)
    distance_covered_km = Column(Integer, default=0)
    total_distance_km = Column(Integer, default=500)
    confidence = Column(Integer, default=95)
    last_station_crossed = Column(String, default="")
    lat = Column(Float, nullable=False)
    lon = Column(Float, nullable=False)
    updated_at = Column(String, default="Just now")

    weather_condition = Column(String, default="clear")
    congestion_level = Column(String, default="low")
    season = Column(String, default="winter")
    route_historical_delay = Column(Integer, default=6)
    eta_explanation_json = Column(Text, default="{}")

    stops = relationship(
        "TrainStop",
        back_populates="train",
        order_by="TrainStop.stop_order",
        cascade="all, delete-orphan",
    )
    coaches = relationship(
        "TrainCoach",
        back_populates="train",
        cascade="all, delete-orphan",
    )


class TrainStop(Base):
    __tablename__ = "train_stops"

    id = Column(Integer, primary_key=True, autoincrement=True)
    train_number = Column(String, ForeignKey("trains.train_number"), index=True, nullable=False)
    stop_order = Column(Integer, nullable=False)
    code = Column(String, nullable=False)
    name = Column(String, nullable=False)
    platform = Column(String, default="1")
    distance_km = Column(Integer, default=0)
    scheduled = Column(String, nullable=False)
    actual_or_eta = Column(String, nullable=False)
    relative_note = Column(String, default="")
    halt_mins = Column(Integer, default=2)
    state = Column(String, default="upcoming")
    status_text = Column(String, default="")
    is_major = Column(Boolean, default=True)
    lat = Column(Float, nullable=True)
    lon = Column(Float, nullable=True)

    train = relationship("Train", back_populates="stops")


class TrainCoach(Base):
    __tablename__ = "train_coaches"

    id = Column(Integer, primary_key=True, autoincrement=True)
    train_number = Column(String, ForeignKey("trains.train_number"), index=True, nullable=False)
    coach_id = Column(String, nullable=False)
    class_type = Column(String, nullable=False)
    occupancy = Column(Integer, default=85)
    vacant = Column(Integer, default=4)
    is_user_coach = Column(Boolean, default=False)
    note = Column(String, default="")

    train = relationship("Train", back_populates="coaches")


class Station(Base):
    __tablename__ = "stations"

    code = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    zone = Column(String, nullable=False)
    division = Column(String, nullable=False)
    grade = Column(String, default="NSG-1")
    elevation = Column(String, default="20m AMSL")
    weather = Column(String, default="26°C • Clear Sky")
    yard_load = Column(Integer, default=65)
    congestion_level = Column(String, default="low")
    avg_dwell_mins = Column(Float, default=4.5)
    platforms = Column(Integer, default=6)
    active_trains = Column(Integer, default=30)
    avg_delay_minutes = Column(Integer, default=6)
    section_congestion_index = Column(String, default="2.5 / 5.0")
    recommended_route = Column(String, default="Main Up/Dn")
    lat = Column(Float, nullable=False)
    lon = Column(Float, nullable=False)
    delay_trends_json = Column(Text, default="[]")
    platform_grid_json = Column(Text, default="[]")
    arrivals_json = Column(Text, default="[]")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String, primary_key=True, index=True)
    portal = Column(String, index=True, nullable=False)
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    severity = Column(String, default="info")
    timestamp = Column(String, default="Just now")
    read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class PnrRecord(Base):
    __tablename__ = "pnr_records"

    pnr_digits = Column(String, primary_key=True, index=True)
    pnr_formatted = Column(String, nullable=False)
    train_number = Column(String, nullable=False)
    passenger_name = Column(String, nullable=False)
    coach = Column(String, nullable=False)
    seat = Column(String, nullable=False)
    boarding = Column(String, nullable=False)
    destination = Column(String, nullable=False)
    status = Column(String, default="CNF")


class SystemLog(Base):
    __tablename__ = "system_logs"

    id = Column(String, primary_key=True, index=True)
    timestamp = Column(String, nullable=False)
    service = Column(String, nullable=False)
    event = Column(String, nullable=False)
    status = Column(String, default="on_time")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
