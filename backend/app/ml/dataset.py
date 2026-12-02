from pathlib import Path
import numpy as np
import pandas as pd

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
RSTGCN_DIR = (
    BACKEND_DIR
    / "data"
    / "RSTGCN"
    / "RSTGCN-main"
    / "RSTGCN-main"
    / "Indian-Railway-Network-and-Delays"
    / "Indian-Railway-Network-and-Delays"
)

ROUTES_CSV = RSTGCN_DIR / "train_routes_Sep2024.csv"
DELAYS_CSV = RSTGCN_DIR / "train_routes_delays_Sep2024.csv"
EDGES_CSV = RSTGCN_DIR / "IRN_edges.csv"
ZONES_JSON = RSTGCN_DIR / "stations_zones_mapping.json"
CUSTOM_DATASET_PATH = BACKEND_DIR / "data" / "journey_delays.csv"


def parse_12h_to_minutes(time_str: str) -> int | None:
    """Parse '08:00 AM' or '16:55' into minutes since midnight [0..1439]."""
    if not isinstance(time_str, str):
        return None
    s = time_str.strip().upper()
    if not s or s in ("NAN", "NONE", "-", "--"):
        return None
    try:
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
    except Exception:
        return None


def classify_train_type(train_name: str) -> str:
    n = str(train_name).upper()
    if "VANDE BHARAT" in n:
        return "Vande Bharat"
    if "RAJDHANI" in n or "TEJAS" in n:
        return "Rajdhani & Tejas"
    if "SHATABDI" in n or "SF" in n or "SUPERFAST" in n or "DURONTO" in n:
        return "Shatabdi & Superfast"
    return "Mail / Express"


def load_real_corridor_dataset(max_rows: int = 24000) -> pd.DataFrame:
    """
    Build ML training samples directly from the real September 2024 Indian Railways
    routes, edges, and delay logs (RSTGCN dataset), grouped by (train, date)
    as journey_id so train/test split has zero intra-journey data leakage.
    """
    if CUSTOM_DATASET_PATH.exists():
        return pd.read_csv(CUSTOM_DATASET_PATH)

    if not ROUTES_CSV.exists() or not DELAYS_CSV.exists():
        raise FileNotFoundError(
            f"Real RSTGCN datasets not found under {RSTGCN_DIR}. "
            "Please place train_routes_Sep2024.csv and train_routes_delays_Sep2024.csv in backend/data/."
        )

    routes = pd.read_csv(ROUTES_CSV)
    edges = pd.read_csv(EDGES_CSV) if EDGES_CSV.exists() else pd.DataFrame()

    # Compute average edge traffic (ntrains) per station to proxy Route_Congestion
    station_traffic: dict[str, float] = {}
    if not edges.empty:
        from_avg = edges.groupby("from")["ntrains"].mean()
        to_avg = edges.groupby("to")["ntrains"].mean()
        combined = pd.concat([from_avg, to_avg], axis=1).mean(axis=1)
        station_traffic = combined.to_dict()

    # Destination & origin info per train from routes
    routes = routes.sort_values(["trainNumber", "stnSerialNumber"])
    train_names = routes.groupby("trainNumber")["trainName"].first().to_dict()
    dest_info = (
        routes.groupby("trainNumber")
        .tail(1)
        .set_index("trainNumber")[["stnSerialNumber", "distance", "arrivalTime"]]
        .to_dict(orient="index")
    )

    route_lookup = (
        routes.drop_duplicates(subset=["trainNumber", "station_code"])
        .set_index(["trainNumber", "station_code"])[["stnSerialNumber", "distance"]]
        .to_dict(orient="index")
    )

    # Read a clean slice of real September 2024 observations (first 250k rows covers >10,000 journeys)
    delays = pd.read_csv(DELAYS_CSV, nrows=250000)
    delays["arr_delay"] = pd.to_numeric(delays["arr_delay"], errors="coerce")
    delays = delays.dropna(subset=["arr_delay", "sch_arr", "act_arr"])

    # Compute historical average delay per train from real observations
    train_hist_delay = delays.groupby("train")["arr_delay"].mean().to_dict()

    # Keep only journeys where destination station observation is also present
    delays["journey_id"] = delays["train"].astype(str) + "_" + delays["date"].astype(str)
    dest_stations = {
        t: str(routes[routes["trainNumber"] == t].iloc[-1]["station_code"])
        for t in delays["train"].unique()
        if t in dest_info
    }

    dest_rows = delays[
        delays.apply(lambda r: r["station"] == dest_stations.get(r["train"]), axis=1)
    ][["journey_id", "sch_arr", "act_arr", "arr_delay"]].drop_duplicates("journey_id")
    dest_map = dest_rows.set_index("journey_id").to_dict(orient="index")

    delays = delays[delays["journey_id"].isin(dest_map.keys())].copy()
    delays = delays.sort_values(["journey_id"]).reset_index(drop=True)

    records = []
    prev_delay_by_journey: dict[str, float] = {}

    for row in delays.itertuples(index=False):
        t_num = row.train
        st_code = row.station
        j_id = row.journey_id
        if t_num not in dest_info or (t_num, st_code) not in route_lookup:
            continue

        d_info = dest_info[t_num]
        s_info = route_lookup[(t_num, st_code)]
        dist_rem = float(d_info["distance"]) - float(s_info["distance"])
        stops_rem = int(d_info["stnSerialNumber"]) - int(s_info["stnSerialNumber"])

        # Skip terminus itself (stops_rem == 0)
        if stops_rem <= 0 or dist_rem <= 5:
            continue

        cur_sch = parse_12h_to_minutes(row.sch_arr)
        cur_act = parse_12h_to_minutes(row.act_arr)
        dest_obs = dest_map[j_id]
        dest_sch = parse_12h_to_minutes(dest_obs["sch_arr"])
        dest_act = parse_12h_to_minutes(dest_obs["act_arr"])

        if None in (cur_sch, cur_act, dest_sch, dest_act):
            continue

        # Handle overnight wrap-around
        sched_rem = (dest_sch - cur_sch) % 1440
        if sched_rem == 0:
            sched_rem = max(15, int(round((dist_rem / 65.0) * 60)))

        # Real remaining minutes = scheduled remaining + (dest_delay - current_delay) adjustment
        cur_delay = float(np.clip(row.arr_delay, -30.0, 360.0))
        dest_delay = float(np.clip(dest_obs["arr_delay"], -30.0, 360.0))
        actual_rem = max(5.0, float(sched_rem) + (dest_delay - cur_delay))
        baseline_rem = max(5.0, float(sched_rem) + cur_delay)

        prev_delay = prev_delay_by_journey.get(j_id, cur_delay)
        prev_delay_by_journey[j_id] = cur_delay

        traffic = station_traffic.get(st_code, 18.0)
        congestion = "High" if traffic >= 35 else "Moderate" if traffic >= 15 else "Low"
        # Derive weather proxy only from current/prior observed delay (zero future leakage)
        weather = "Heavy Rain" if cur_delay >= 45 else "Light Rain" if cur_delay >= 15 else "Clear"

        records.append(
            {
                "journey_id": j_id,
                "Current_Delay_Minutes": round(cur_delay, 1),
                "Distance_Remaining_KM": round(dist_rem, 1),
                "Stops_Remaining": stops_rem,
                "Route_Historical_Delay": round(float(train_hist_delay.get(t_num, 10.0)), 1),
                "Previous_Station_Delay": round(prev_delay, 1),
                "Scheduled_Remaining_Minutes": round(float(sched_rem), 1),
                "Weather_Condition": weather,
                "Route_Congestion": congestion,
                "Season": "Monsoon",  # September 2024 dataset
                "Train_Type": classify_train_type(train_names.get(t_num, "")),
                "Baseline_Predicted_Remaining": round(baseline_rem, 1),
                "Actual_Time_Remaining_Minutes": round(actual_rem, 1),
            }
        )

        if len(records) >= max_rows:
            break

    return pd.DataFrame(records)
