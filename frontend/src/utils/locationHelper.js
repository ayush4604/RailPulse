const USER_CITY_KEY = 'railpulse_user_city';

function haversineKm([lat1, lon1], [lat2, lon2]) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestStation(coords, stations) {
  if (!coords || !stations?.length) return null;
  let best = stations[0];
  let bestDist = Infinity;
  for (const st of stations) {
    if (!Array.isArray(st.coordinates)) continue;
    const d = haversineKm(coords, st.coordinates);
    if (d < bestDist) {
      bestDist = d;
      best = st;
    }
  }
  return { ...best, distanceKm: Math.round(bestDist) };
}

export function getSavedUserCity() {
  try {
    const raw = localStorage.getItem(USER_CITY_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveUserCity(cityObj) {
  try {
    if (!cityObj) {
      localStorage.removeItem(USER_CITY_KEY);
    } else {
      localStorage.setItem(USER_CITY_KEY, JSON.stringify(cityObj));
    }
  } catch {
    // Ignore storage errors
  }
}

export function trainMatchesCity(train, city) {
  if (!city) return false;
  const code = city.code?.toLowerCase() || '';
  const name = city.name?.toLowerCase().split(' ')[0] || '';
  const fields = [
    train.origin?.code,
    train.origin?.name,
    train.destination?.code,
    train.destination?.name,
    train.currentStation,
    train.nextStation,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (fields.includes(code) || (name && fields.includes(name))) return true;
  return Boolean(
    train.stops?.some(
      (s) =>
        s.code?.toLowerCase() === code ||
        (name && s.name?.toLowerCase().includes(name))
    )
  );
}
