from concurrent.futures import ThreadPoolExecutor
import time
import httpx
from app.config import settings

WMO_WEATHER_LABELS = {
    0: "Clear Sky",
    1: "Mainly Clear",
    2: "Partly Cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Dense Fog",
    51: "Light Drizzle",
    53: "Drizzle",
    61: "Light Rain",
    63: "Moderate Rain",
    65: "Heavy Rain",
    80: "Rain Showers",
    95: "Thunderstorm",
}

# 15-minute in-memory weather cache keyed by (lat_rounded, lon_rounded)
_WEATHER_CACHE: dict[tuple[float, float], tuple[float, str]] = {}
_WEATHER_TTL_SEC = 900.0


def fetch_live_weather(lat: float, lon: float) -> str | None:
    """
    Fetch real live temperature and sky condition from Open-Meteo (free, keyless)
    with a 15-minute in-memory cache and fast 0.9s timeout.
    """
    if not settings.live_weather_enabled:
        return None

    key = (round(lat, 2), round(lon, 2))
    now = time.time()
    cached = _WEATHER_CACHE.get(key)
    if cached and (now - cached[0]) < _WEATHER_TTL_SEC:
        return cached[1]

    try:
        resp = httpx.get(
            "https://api.open-meteo.com/v1/forecast",
            params={"latitude": lat, "longitude": lon, "current_weather": "true"},
            timeout=0.9,
        )
        if resp.status_code == 200:
            cw = resp.json().get("current_weather", {})
            temp = cw.get("temperature")
            code = cw.get("weathercode", 0)
            if temp is not None:
                desc = WMO_WEATHER_LABELS.get(int(code), "Live")
                label = f"{round(temp)}°C • {desc}"
                _WEATHER_CACHE[key] = (now, label)
                return label
    except Exception:
        return None
    return None


def fetch_weather_batch(coords_list: list[tuple[float, float]]) -> list[str | None]:
    """Fetch live weather for multiple stations concurrently."""
    if not coords_list or not settings.live_weather_enabled:
        return [None] * len(coords_list)
    with ThreadPoolExecutor(max_workers=min(8, len(coords_list))) as pool:
        return list(pool.map(lambda c: fetch_live_weather(c[0], c[1]), coords_list))


def fetch_live_pnr_from_rapidapi(pnr_digits: str) -> dict | None:
    """
    Optional real Indian Railways PNR lookup via RapidAPI when RAPIDAPI_KEY is set.
    """
    if not settings.rapidapi_key:
        return None
    try:
        resp = httpx.get(
            f"https://{settings.rapidapi_host}/api/trains/v1/train/pnr",
            params={"pnr": pnr_digits},
            headers={
                "x-rapidapi-key": settings.rapidapi_key,
                "x-rapidapi-host": settings.rapidapi_host,
            },
            timeout=4.0,
        )
        if resp.status_code == 200:
            data = resp.json().get("data") or resp.json()
            if data and data.get("trainNumber"):
                return data
    except Exception:
        return None
    return None
