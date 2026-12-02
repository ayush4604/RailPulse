import json
from app.models import Station, Train


def serialize_train(train: Train) -> dict:
    """Convert a Train ORM instance (and eager stops/coaches) into frontend JSON."""
    explanation = None
    if train.eta_explanation_json:
        try:
            parsed = json.loads(train.eta_explanation_json)
            if parsed:
                explanation = parsed
        except json.JSONDecodeError:
            explanation = None

    return {
        "id": train.id,
        "trainNumber": train.train_number,
        "name": train.name,
        "type": train.train_type,
        "runsDaily": train.runs_daily,
        "origin": {"code": train.origin_code, "name": train.origin_name},
        "destination": {"code": train.destination_code, "name": train.destination_name},
        "departureTime": train.departure_time,
        "duration": train.duration,
        "currentStation": train.current_station,
        "nextStation": train.next_station,
        "nextStationPlatform": train.next_station_platform,
        "nextStationEta": train.next_station_eta,
        "nextStationEtaMins": train.next_station_eta_mins,
        "nextStationDistanceKm": train.next_station_distance_km,
        "scheduledArrival": train.scheduled_arrival,
        "baselineEta": train.baseline_eta,
        "predictedEta": train.predicted_eta,
        "etaRange": train.eta_range,
        "remainingMinutes": train.remaining_minutes,
        "delayMinutes": train.delay_minutes,
        "additionalDelayMinutes": train.additional_delay_minutes,
        "platform": train.platform,
        "status": train.status,
        "speedKmph": train.speed_kmph,
        "distanceCoveredKm": train.distance_covered_km,
        "totalDistanceKm": train.total_distance_km,
        "confidence": train.confidence,
        "lastStationCrossed": train.last_station_crossed,
        "coordinates": [train.lat, train.lon],
        "updatedAt": train.updated_at,
        "etaExplanation": explanation,
        "stops": [
            {
                "code": s.code,
                "name": s.name,
                "platform": s.platform,
                "distanceKm": s.distance_km,
                "scheduled": s.scheduled,
                "actualOrEta": s.actual_or_eta,
                "relativeNote": s.relative_note,
                "haltMins": s.halt_mins,
                "state": s.state,
                "statusText": s.status_text,
                "isMajor": s.is_major,
                "coordinates": [s.lat, s.lon] if s.lat is not None and s.lon is not None else None,
            }
            for s in train.stops
        ],
        "coaches": [
            {
                "id": c.coach_id,
                "classType": c.class_type,
                "occupancy": c.occupancy,
                "vacant": c.vacant,
                "isUserCoach": c.is_user_coach,
                "note": c.note,
            }
            for c in train.coaches
        ],
    }


def serialize_station(station: Station) -> dict:
    """Convert a Station ORM instance into frontend JSON."""
    return {
        "code": station.code,
        "name": station.name,
        "zone": station.zone,
        "division": station.division,
        "grade": station.grade,
        "elevation": station.elevation,
        "weather": station.weather,
        "yardLoad": station.yard_load,
        "congestionLevel": station.congestion_level,
        "avgDwellMins": station.avg_dwell_mins,
        "platforms": station.platforms,
        "activeTrains": station.active_trains,
        "avgDelayMinutes": station.avg_delay_minutes,
        "sectionCongestionIndex": station.section_congestion_index,
        "recommendedRoute": station.recommended_route,
        "coordinates": [station.lat, station.lon],
        "delayTrends": json.loads(station.delay_trends_json or "[]"),
        "platformGrid": json.loads(station.platform_grid_json or "[]"),
        "arrivals": json.loads(station.arrivals_json or "[]"),
    }
