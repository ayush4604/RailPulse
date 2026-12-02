import json
from pathlib import Path
import pandas as pd
from sqlalchemy.orm import Session

from app.ml.dataset import (
    DELAYS_CSV,
    EDGES_CSV,
    ROUTES_CSV,
    ZONES_JSON,
    classify_train_type,
    parse_12h_to_minutes,
)
from app.ml.predictor import format_clock, predict_eta
from app.models import Notification, PnrRecord, Station, SystemLog, Train, TrainCoach, TrainStop

# Real geographic coordinates (lat, lon) for major Indian Railways stations
STATION_COORDS: dict[str, tuple[float, float]] = {
    "NDLS": (28.6419, 77.2193),
    "NZM": (28.5889, 77.2535),
    "DLI": (28.6619, 77.2279),
    "ANVT": (28.6469, 77.3160),
    "MMCT": (18.9696, 72.8193),
    "BCT": (18.9696, 72.8193),
    "BDTS": (19.0626, 72.8408),
    "CSMT": (18.9401, 72.8355),
    "LTT": (19.0702, 72.8913),
    "BVI": (19.2288, 72.8541),
    "ST": (21.2050, 72.8407),
    "NVS": (20.9467, 72.9520),
    "BL": (20.5992, 72.9342),
    "BH": (21.7051, 72.9959),
    "AKV": (21.6264, 73.0152),
    "BRC": (22.3106, 73.1812),
    "ADI": (23.0268, 72.6009),
    "GNC": (23.2291, 72.6289),
    "RTM": (23.3315, 75.0367),
    "KOTA": (25.2138, 75.8648),
    "MTJ": (27.4762, 77.6730),
    "AGC": (27.1583, 77.9896),
    "HWH": (22.5839, 88.3426),
    "SDAH": (22.5671, 88.3702),
    "BWN": (23.2504, 87.8705),
    "DGR": (23.4945, 87.3142),
    "ASN": (23.6912, 86.9746),
    "DHN": (23.7924, 86.4288),
    "GAYA": (24.8037, 84.9998),
    "PNBE": (25.6032, 85.1370),
    "DDU": (25.2768, 83.1202),
    "PRYJ": (25.4448, 81.8295),
    "CNB": (26.4539, 80.3512),
    "LKO": (26.8318, 80.9225),
    "GKP": (26.7595, 83.3818),
    "BPL": (23.2683, 77.4126),
    "JHS": (25.4426, 78.5554),
    "NGP": (21.1520, 79.0885),
    "PUNE": (18.5289, 73.8744),
    "SBC": (12.9781, 77.5697),
    "MAS": (13.0827, 80.2750),
    "ASR": (31.6331, 74.8671),
    "JP": (26.9196, 75.7878),
    "JU": (26.2837, 73.0226),
}

PRIORITY_TRAINS = [
    12952, 12954, 12951, 20902, 12010, 12926, 12301, 12303, 12901, 12138,
    12903, 12904, 12953, 12002, 12925, 12302, 12304, 22953, 19015, 12423,
]

HUB_STATIONS = [
    ("BRC", "Vadodara Junction", 7, 36),
    ("ST", "Surat Junction", 4, 13),
    ("NDLS", "New Delhi", 16, 216),
    ("MMCT", "Mumbai Central", 9, 11),
    ("HWH", "Howrah Junction", 23, 12),
    ("CNB", "Kanpur Central", 10, 126),
    ("PNBE", "Patna Junction", 10, 53),
    ("ADI", "Ahmedabad Junction", 12, 53),
]


def _interpolate_coords(stops_list: list[dict]) -> None:
    """Fill missing station coordinates via linear interpolation between known hubs."""
    known_indices = [
        i for i, s in enumerate(stops_list) if s["code"] in STATION_COORDS
    ]
    if not known_indices:
        for s in stops_list:
            s["lat"], s["lon"] = 22.9734, 78.6569
        return

    first_idx = known_indices[0]
    first_lat, first_lon = STATION_COORDS[stops_list[first_idx]["code"]]
    for i in range(first_idx):
        stops_list[i]["lat"], stops_list[i]["lon"] = first_lat, first_lon

    last_idx = known_indices[-1]
    last_lat, last_lon = STATION_COORDS[stops_list[last_idx]["code"]]
    for i in range(last_idx + 1, len(stops_list)):
        stops_list[i]["lat"], stops_list[i]["lon"] = last_lat, last_lon

    for k in range(len(known_indices) - 1):
        i1, i2 = known_indices[k], known_indices[k + 1]
        lat1, lon1 = STATION_COORDS[stops_list[i1]["code"]]
        lat2, lon2 = STATION_COORDS[stops_list[i2]["code"]]
        stops_list[i1]["lat"], stops_list[i1]["lon"] = lat1, lon1
        stops_list[i2]["lat"], stops_list[i2]["lon"] = lat2, lon2
        span = i2 - i1
        for step in range(1, span):
            frac = step / span
            stops_list[i1 + step]["lat"] = round(lat1 + (lat2 - lat1) * frac, 4)
            stops_list[i1 + step]["lon"] = round(lon1 + (lon2 - lon1) * frac, 4)


def import_real_datasets(db: Session, reset: bool = False) -> dict:
    """
    Populate SQLite from real September 2024 Indian Railways routes, delays,
    station-zone mappings, and rail network edges (RSTGCN dataset).
    """
    if not reset and db.query(Train).first():
        return {"status": "already_populated"}

    if reset:
        db.query(TrainStop).delete()
        db.query(TrainCoach).delete()
        db.query(Train).delete()
        db.query(Station).delete()
        db.query(Notification).delete()
        db.query(PnrRecord).delete()
        db.query(SystemLog).delete()
        db.commit()

    routes = pd.read_csv(ROUTES_CSV)
    routes = routes.sort_values(["trainNumber", "stnSerialNumber"])
    delays = pd.read_csv(DELAYS_CSV, nrows=300000)
    delays["arr_delay"] = pd.to_numeric(delays["arr_delay"], errors="coerce").fillna(0.0)
    zones = json.loads(ZONES_JSON.read_text(encoding="utf-8")) if ZONES_JSON.exists() else {}
    edges = pd.read_csv(EDGES_CSV) if EDGES_CSV.exists() else pd.DataFrame()

    # Select priority trains present in routes + top trains with delay logs
    available_trains = set(routes["trainNumber"].unique())
    selected_trains = [t for t in PRIORITY_TRAINS if t in available_trains]

    delay_counts = delays["train"].value_counts().index.tolist()
    for t in delay_counts:
        if t in available_trains and t not in selected_trains:
            selected_trains.append(int(t))
        if len(selected_trains) >= 24:
            break

    train_mean_delay = delays.groupby("train")["arr_delay"].mean().to_dict()
    station_traffic = (
        edges.groupby("from")["ntrains"].mean().to_dict() if not edges.empty else {}
    )

    imported_trains = 0
    for t_num in selected_trains:
        t_routes = routes[routes["trainNumber"] == t_num].drop_duplicates("station_code")
        if len(t_routes) < 2:
            continue

        t_name = str(t_routes.iloc[0]["trainName"]).strip()
        t_type = classify_train_type(t_name)
        origin_row = t_routes.iloc[0]
        dest_row = t_routes.iloc[-1]

        t_delays = delays[delays["train"] == t_num]
        station_delay_map = (
            t_delays.groupby("station")["arr_delay"].mean().round().to_dict()
            if not t_delays.empty
            else {}
        )

        # Pick mid-journey checkpoint (~60% along the route) as current live snapshot
        mid_idx = max(1, min(len(t_routes) - 2, int(len(t_routes) * 0.6)))
        cur_row = t_routes.iloc[mid_idx]
        next_row = t_routes.iloc[min(len(t_routes) - 1, mid_idx + 1)]
        prev_row = t_routes.iloc[max(0, mid_idx - 1)]

        cur_delay = int(max(0, round(station_delay_map.get(cur_row["station_code"], train_mean_delay.get(t_num, 6)))))
        total_dist = max(50, int(round(float(dest_row["distance"]))))
        covered_dist = int(round(float(cur_row["distance"])))
        dist_rem = max(20, total_dist - covered_dist)
        stops_rem = max(1, len(t_routes) - 1 - mid_idx)

        sched_arr_mins = parse_12h_to_minutes(str(dest_row["arrivalTime"])) or 540
        dep_mins = parse_12h_to_minutes(str(origin_row["departureTime"])) or 360
        total_dur_mins = (sched_arr_mins - dep_mins) % 1440 or 480
        dur_str = f"{total_dur_mins // 60:02d}h {total_dur_mins % 60:02d}m"

        traffic = station_traffic.get(str(cur_row["station_code"]), 18.0)
        congestion = "high" if traffic >= 35 else "moderate" if traffic >= 15 else "low"
        hist_delay = max(1, int(round(train_mean_delay.get(t_num, 8.0))))

        pred = predict_eta(
            scheduled_minutes=sched_arr_mins,
            current_delay=cur_delay,
            distance_remaining=dist_rem,
            stops_remaining=stops_rem,
            route_historical_delay=hist_delay,
            weather="clear",
            congestion=congestion,
            season="monsoon",
            train_type=t_type,
        )

        stops_payload = []
        for idx, (_, srow) in enumerate(t_routes.iterrows()):
            st_code = str(srow["station_code"])
            st_name = str(srow["station_name"])
            state = "passed" if idx < mid_idx else "current" if idx == mid_idx else "upcoming"
            sch_time = str(srow["arrivalTime"]) if idx > 0 else str(srow["departureTime"])
            sch_m = parse_12h_to_minutes(sch_time) or 0
            if state == "upcoming":
                stop_delay = max(0, int(pred["totalExpectedDelay"]))
            else:
                stop_delay = max(0, int(round(station_delay_map.get(st_code, cur_delay))))
            act_eta = format_clock(sch_m + stop_delay)

            stops_payload.append(
                {
                    "code": st_code,
                    "name": st_name,
                    "platform": str((idx % 5) + 1),
                    "distance_km": int(round(float(srow["distance"]))),
                    "scheduled": sch_time,
                    "actual_or_eta": act_eta,
                    "relative_note": "Departed" if state == "passed" else "Current Location" if state == "current" else "Upcoming Halt",
                    "halt_mins": 0 if idx in (0, len(t_routes) - 1) else 3,
                    "state": state,
                    "status_text": f"+{stop_delay}m delay" if stop_delay > 0 else "On Time",
                    "is_major": idx in (0, mid_idx, len(t_routes) - 1) or idx % max(1, len(t_routes) // 5) == 0,
                }
            )

        _interpolate_coords(stops_payload)
        cur_stop = stops_payload[mid_idx]

        explanation = {
            "weather": {
                "title": "Weather & Visibility",
                "summary": "Live station weather synced from Open-Meteo telemetry across corridor hubs.",
                "badge": "Live Telemetry Active",
            },
            "congestion": {
                "title": "Track Congestion",
                "summary": f"Corridor edge density around {cur_row['station_name']} ({int(round(traffic))} daily trains/edge).",
                "badge": f"Congestion: {congestion.title()}",
            },
            "recovery": {
                "title": "Historical Pattern (Sep 2024)",
                "summary": f"Observed September 2024 mean delay for {t_num} is {hist_delay} min across recorded journeys.",
                "badge": f"Mean Delay: {hist_delay}m",
            },
        }

        train_obj = Train(
            id=f"TRN-{t_num}",
            train_number=str(t_num),
            name=t_name,
            train_type=t_type,
            runs_daily=True,
            origin_code=str(origin_row["station_code"]),
            origin_name=str(origin_row["station_name"]),
            destination_code=str(dest_row["station_code"]),
            destination_name=str(dest_row["station_name"]),
            departure_time=str(origin_row["departureTime"]),
            duration=dur_str,
            current_station=f"{cur_row['station_name']} ({cur_row['station_code']})",
            next_station=f"{next_row['station_name']} ({next_row['station_code']})",
            next_station_platform=str((mid_idx + 1) % 5 + 1),
            next_station_eta=str(next_row["arrivalTime"]),
            next_station_eta_mins=max(8, int(round((float(next_row["distance"]) - covered_dist) / 1.4))),
            next_station_distance_km=max(5, int(round(float(next_row["distance"]) - covered_dist))),
            scheduled_arrival=str(dest_row["arrivalTime"]),
            baseline_eta=pred["baselineEta"],
            predicted_eta=pred["mlEta"],
            eta_range=f"{pred['rangeLow']} – {pred['rangeHigh']}",
            remaining_minutes=pred["predictedRemainingMinutes"],
            delay_minutes=cur_delay,
            additional_delay_minutes=pred["additionalDelay"],
            platform=str((mid_idx % 5) + 1),
            status=pred["status"],
            speed_kmph=115 if t_type == "Vande Bharat" else 102 if t_type == "Rajdhani & Tejas" else 88,
            distance_covered_km=covered_dist,
            total_distance_km=total_dist,
            confidence=96 if pred["status"] == "on_time" else 89,
            last_station_crossed=str(prev_row["station_name"]),
            lat=cur_stop["lat"],
            lon=cur_stop["lon"],
            updated_at="Synced from Sep 2024 DB",
            weather_condition="clear",
            congestion_level=congestion,
            season="monsoon",
            route_historical_delay=hist_delay,
            eta_explanation_json=json.dumps(explanation),
        )
        db.add(train_obj)

        for order_idx, sp in enumerate(stops_payload):
            db.add(
                TrainStop(
                    train_number=str(t_num),
                    stop_order=order_idx,
                    **sp,
                )
            )

        if str(t_num) in ("12952", "12954", "12301"):
            for cid, ctype, occ, vac, is_user, note in [
                ("B1", "3A AC", 92, 5, False, "5 Vacant Berths available"),
                ("B2", "3A AC", 96, 2, False, "2 Vacant Berths available"),
                ("B4", "3A AC", 90, 4, True, "4 Vacant Berths (Bay 1 & Bay 5)"),
                ("A1", "2A AC", 84, 7, False, "7 Vacant Berths • TTE Upgrade"),
            ]:
                db.add(
                    TrainCoach(
                        train_number=str(t_num),
                        coach_id=cid,
                        class_type=ctype,
                        occupancy=occ,
                        vacant=vac,
                        is_user_coach=is_user,
                        note=note,
                    )
                )
        imported_trains += 1

    # Import real stations with real arrivals, zones, and hourly delay trends from Sep 2024
    delays["hour_slot"] = delays["sch_arr"].apply(
        lambda x: f"{((parse_12h_to_minutes(str(x)) or 0) // 180) * 3:02d}:00"
    )
    imported_stations = 0
    for code, name, pf_count, elev in HUB_STATIONS:
        lat, lon = STATION_COORDS.get(code, (22.9734, 78.6569))
        zone = zones.get(code, "IR")
        st_delays = delays[delays["station"] == code]
        avg_delay = int(max(0, round(st_delays["arr_delay"].mean()))) if not st_delays.empty else 6

        trends_grp = st_delays.groupby("hour_slot")["arr_delay"].mean().round().to_dict() if not st_delays.empty else {}
        delay_trends = [
            {"slot": f"{h:02d}:00", "delay": int(max(0, trends_grp.get(f"{h:02d}:00", avg_delay)))}
            for h in range(0, 24, 3)
        ]

        # Real arriving trains from train_routes_Sep2024.csv
        st_routes = routes[routes["station_code"] == code].drop_duplicates("trainNumber").head(8)
        arrivals = []
        for _, ar in st_routes.iterrows():
            tn = int(ar["trainNumber"])
            t_all = routes[routes["trainNumber"] == tn]
            orig_c = str(t_all.iloc[0]["station_code"])
            dest_c = str(t_all.iloc[-1]["station_code"])
            d_val = int(max(0, round(train_mean_delay.get(tn, avg_delay))))
            sch_a = str(ar["arrivalTime"])
            sch_m = parse_12h_to_minutes(sch_a) or 0
            pred_a = format_clock(sch_m + d_val)
            st_status = "critical_delay" if d_val > 25 else "delayed" if d_val > 5 else "on_time"
            arrivals.append(
                {
                    "trainNo": str(tn),
                    "name": str(ar["trainName"]),
                    "route": f"{orig_c} → {dest_c}",
                    "pf": f"PF {(tn % pf_count) + 1}",
                    "sched": sch_a,
                    "staticDelay": f"+{d_val}m" if d_val > 0 else "RT",
                    "predicted": f"{pred_a} (+{d_val}m)" if d_val > 0 else f"{pred_a} (On Time)",
                    "halt": "5m",
                    "status": st_status,
                }
            )

        platform_grid = [
            {
                "pf": f"P{i + 1}",
                "detail": f"{arrivals[i]['trainNo']} {arrivals[i]['name']} ({arrivals[i]['sched']})" if i < len(arrivals) else "Line Berthing Slot Open",
                "status": "Reserved" if i < len(arrivals) else "Clear",
                "badge": arrivals[i]["status"] if i < len(arrivals) else "on_time",
            }
            for i in range(min(6, pf_count))
        ]

        traffic = station_traffic.get(code, 20.0)
        cong_lvl = "high" if traffic >= 35 else "moderate" if traffic >= 15 else "low"

        db.add(
            Station(
                code=code,
                name=name,
                zone=f"{zone} Zone",
                division=name.split()[0],
                grade="NSG-1",
                elevation=f"{elev}m AMSL",
                weather="Live Weather Syncing...",
                yard_load=min(95, int(40 + traffic)),
                congestion_level=cong_lvl,
                avg_dwell_mins=5.0,
                platforms=pf_count,
                active_trains=len(routes[routes["station_code"] == code]["trainNumber"].unique()),
                avg_delay_minutes=avg_delay,
                section_congestion_index=f"{min(5.0, round(1.5 + traffic / 15, 1))} / 5.0",
                recommended_route="Main Up/Dn",
                lat=lat,
                lon=lon,
                delay_trends_json=json.dumps(delay_trends),
                platform_grid_json=json.dumps(platform_grid),
                arrivals_json=json.dumps(arrivals),
            )
        )
        imported_stations += 1

    # Real delay alerts derived from actual highest-delay observations in Sep 2024
    top_delayed = (
        delays.groupby("train")["arr_delay"]
        .mean()
        .sort_values(ascending=False)
        .head(3)
        .to_dict()
    )
    train_name_map = routes.groupby("trainNumber")["trainName"].first().to_dict()
    for idx, (tn, avg_d) in enumerate(top_delayed.items()):
        tname = train_name_map.get(tn, f"Train {tn}")
        mins = int(round(avg_d))
        db.add(
            Notification(
                id=f"NTF-REAL-{idx + 1}",
                portal="passenger",
                title=f"Observed Delay Pattern: {tn} {tname}",
                message=f"September 2024 corridor logs show an average arrival delay of +{mins} mins on this route.",
                severity="danger" if mins > 30 else "warning",
                timestamp="Sep 2024 Telemetry",
                read=False,
            )
        )

    db.add(
        Notification(
            id="NTF-ADM-1",
            portal="admin",
            title="Real Dataset Loaded (RSTGCN Sep 2024)",
            message=f"Imported {imported_trains} corridor trains and {imported_stations} stations from real Indian Railways CSVs.",
            severity="info",
            timestamp="Startup",
            read=False,
        )
    )

    # Sample PNR records linked to real imported trains
    for pnr_d, pnr_f, tn, pname, coach, seat, brd, dst in [
        ("2849103841", "284-9103841", "12952", "Rajesh Varma", "B4", "24 (Side Lower)", "New Delhi (NDLS)", "Mumbai Central (MMCT)"),
        ("4518291044", "451-8291044", "12954", "Anita Sharma", "A1", "12 (Upper)", "H. Nizamuddin (NZM)", "Mumbai Central (MMCT)"),
        ("7392014588", "739-2014588", "12301", "Vikram Patel", "B2", "18 (Window)", "Howrah (HWH)", "New Delhi (NDLS)"),
    ]:
        db.add(
            PnrRecord(
                pnr_digits=pnr_d,
                pnr_formatted=pnr_f,
                train_number=tn,
                passenger_name=pname,
                coach=coach,
                seat=seat,
                boarding=brd,
                destination=dst,
                status="CNF",
            )
        )

    db.add(
        SystemLog(
            id="LOG-REAL-1",
            timestamp="Startup",
            service="Real Data Importer",
            event=f"Loaded {imported_trains} trains & {imported_stations} stations from train_routes_Sep2024.csv and train_routes_delays_Sep2024.csv.",
            status="on_time",
        )
    )
    db.commit()
    return {"status": "imported", "trains": imported_trains, "stations": imported_stations}
