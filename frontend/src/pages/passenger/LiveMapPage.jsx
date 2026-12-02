import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Circle,
  Polyline,
  Marker,
  Popup,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import {
  TrainFront,
  LocateFixed,
  RefreshCw,
  Gauge,
  Clock,
  MapPin,
  BellRing,
  Share2,
  TrendingDown,
  TrendingUp,
  CloudRain,
} from 'lucide-react';
import {
  PageHeader,
  LoadingSpinner,
  ErrorMessage,
  StatusBadge,
  AnimatedCounter,
} from '../../components';
import { RP_EASE, RP_SPRING_GENTLE } from '../../components/motion/MotionPrimitives';
import { railService } from '../../services/railService';
import { getSavedUserCity, trainMatchesCity } from '../../utils/locationHelper';

const WEATHER_ZONES = [
  {
    id: 'wz-1',
    name: 'South Gujarat Coastal Rain Belt',
    center: [20.9, 72.9],
    radius: 55000,
    color: '#287D70',
    condition: 'Light Rain • Visibility 6 km',
    impact: '+3 min advisory on coastal section',
  },
  {
    id: 'wz-2',
    name: 'Northern Corridor Fog Zone (AGC–NDLS)',
    center: [27.9, 77.6],
    radius: 95000,
    color: '#E5A12B',
    condition: 'Dense Fog • Visibility < 400m',
    impact: 'Speed cap 75 km/h • +12–18 min delay risk',
  },
];

const TRAIN_ICON = L.divIcon({
  className: 'railpulse-train-marker',
  html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:#FFFFFF;border:3px solid #145A43;box-shadow:0 0 0 6px rgba(20,90,67,0.2),0 2px 8px rgba(0,0,0,0.28);color:#145A43;">
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="16" x="4" y="3" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><path d="M8 15h.01"/><path d="M16 15h.01"/></svg>
  </div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

function MapCenterController({ center, zoomTrigger }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, 7, { duration: 0.7 });
    }
  }, [center, zoomTrigger, map]);
  return null;
}

export default function LiveMapPage() {
  const [searchParams] = useSearchParams();
  const [trains, setTrains] = useState([]);
  const [selectedTrainNumber, setSelectedTrainNumber] = useState(
    () => searchParams.get('train') || ''
  );
  const [customTrainInput, setCustomTrainInput] = useState('');
  const [centerTrigger, setCenterTrigger] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [alarmStation, setAlarmStation] = useState('ST');
  const [alarmLeadMins, setAlarmLeadMins] = useState(15);
  const [alarmActive, setAlarmActive] = useState(() => {
    return localStorage.getItem('railpulse_alarm_active') === 'true';
  });
  const [alarmMessage, setAlarmMessage] = useState('');
  const [copiedShare, setCopiedShare] = useState(false);
  const [showWeatherOverlay, setShowWeatherOverlay] = useState(false);

  const handleTrackCustomTrain = async (e) => {
    e.preventDefault();
    const num = customTrainInput.trim();
    if (!num) return;
    setError('');
    try {
      const found = await railService.getTrainByNumber(num);
      setTrains((prev) =>
        prev.some((t) => t.trainNumber === found.trainNumber)
          ? prev
          : [found, ...prev]
      );
      setSelectedTrainNumber(found.trainNumber);
      setCenterTrigger((c) => c + 1);
      setCustomTrainInput('');
    } catch (err) {
      setError(err.message || `Train ${num} not found.`);
    }
  };

  const loadMapData = async () => {
    setLoading(true);
    setError('');
    try {
      const userCity = getSavedUserCity();
      const trainData = await railService.getTrains(
        !searchParams.get('train') && userCity?.code ? userCity.code : ''
      );
      const paramTrain = searchParams.get('train');
      if (paramTrain && !trainData.some((t) => t.trainNumber === paramTrain)) {
        try {
          const single = await railService.getTrainByNumber(paramTrain);
          setTrains([single, ...trainData]);
          setSelectedTrainNumber(single.trainNumber);
        } catch {
          setTrains(trainData);
        }
      } else {
        setTrains(trainData);
        if (!paramTrain && trainData.length > 0) {
          const cityTrain = userCity
            ? trainData.find((t) => trainMatchesCity(t, userCity)) || trainData[0]
            : trainData[0];
          setSelectedTrainNumber(cityTrain.trainNumber);
        }
      }
    } catch (err) {
      setError(err.message || 'Unable to load live tracking data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMapData();
  }, []);

  const activeTrain = useMemo(
    () =>
      trains.find((t) => t.trainNumber === selectedTrainNumber) ||
      trains[0] ||
      null,
    [trains, selectedTrainNumber]
  );

  const stopsWithCoords = useMemo(() => {
    if (!activeTrain) return [];
    if (activeTrain.stops?.length) return activeTrain.stops;
    return [
      {
        code: activeTrain.origin.code,
        name: activeTrain.origin.name,
        platform: '1',
        scheduled: activeTrain.departureTime || '--',
        actualOrEta: activeTrain.departureTime || '--',
        state: 'passed',
        statusText: 'Departed',
        coordinates: activeTrain.coordinates,
      },
      {
        code: activeTrain.destination.code,
        name: activeTrain.destination.name,
        platform: activeTrain.platform,
        scheduled: activeTrain.scheduledArrival,
        actualOrEta: activeTrain.predictedEta,
        state: 'current',
        statusText: activeTrain.currentStation,
        coordinates: activeTrain.coordinates,
      },
    ];
  }, [activeTrain]);

  const { passedCoords, upcomingCoords } = useMemo(() => {
    const coords = stopsWithCoords.filter((s) => Array.isArray(s.coordinates));
    const currentIdx = coords.findIndex((s) => s.state === 'current');
    if (currentIdx === -1) {
      return {
        passedCoords: coords.map((s) => s.coordinates),
        upcomingCoords: [],
      };
    }
    return {
      passedCoords: [
        ...coords.slice(0, currentIdx).map((s) => s.coordinates),
        activeTrain?.coordinates || coords[currentIdx].coordinates,
      ],
      upcomingCoords: [
        activeTrain?.coordinates || coords[currentIdx].coordinates,
        ...coords.slice(currentIdx).map((s) => s.coordinates),
      ],
    };
  }, [stopsWithCoords, activeTrain]);

  const toggleAlarm = () => {
    const next = !alarmActive;
    setAlarmActive(next);
    localStorage.setItem('railpulse_alarm_active', String(next));
    if (next && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    const stopName =
      stopsWithCoords.find((s) => s.code === alarmStation)?.name || alarmStation;
    setAlarmMessage(
      next
        ? `Arrival alarm set for ${stopName} (${alarmLeadMins} min before arrival).`
        : ''
    );
  };

  const handleShareTrip = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  };

  const recoveryDelta = activeTrain?.additionalDelayMinutes ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb="Free Live Train Map"
        title={
          activeTrain
            ? `${activeTrain.trainNumber} – ${activeTrain.name}`
            : 'Where Is My Train Right Now?'
        }
        subtitle={
          activeTrain
            ? `Pick your train to see it on the map and check every station • Updated ${activeTrain.updatedAt}`
            : 'Pick any train below to see its live location and upcoming stations.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleTrackCustomTrain} className="flex items-center gap-1.5">
              <input
                type="text"
                value={customTrainInput}
                onChange={(e) => setCustomTrainInput(e.target.value)}
                placeholder="Any train no. (e.g. 17020)"
                className="w-40 rounded-md border border-rp-border bg-rp-card px-2.5 py-2 text-xs text-rp-text focus:border-rp-primary focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-md bg-rp-primary px-2.5 py-2 text-xs font-semibold text-white hover:bg-rp-primary-dark"
              >
                Go
              </button>
            </form>

            <select
              aria-label="Select train to track"
              value={activeTrain?.trainNumber || ''}
              onChange={(e) => {
                setSelectedTrainNumber(e.target.value);
                setCenterTrigger((c) => c + 1);
              }}
              className="w-full rounded-md border border-rp-border bg-rp-card px-3 py-2 text-xs font-semibold text-rp-text focus:border-rp-primary focus:outline-none sm:w-auto"
            >
              {trains.map((t) => (
                <option key={t.trainNumber} value={t.trainNumber}>
                  {t.trainNumber} • {t.name}
                </option>
              ))}
            </select>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={handleShareTrip}
              className="inline-flex items-center gap-1.5 rounded-md border border-rp-border bg-rp-card px-3 py-2 text-xs font-semibold text-rp-text hover:border-rp-primary hover:text-rp-primary"
            >
              <Share2 className="h-3.5 w-3.5" />
              {copiedShare ? 'Link Copied!' : 'Share Trip'}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={loadMapData}
              className="inline-flex items-center gap-1.5 rounded-md border border-rp-border bg-rp-card px-3 py-2 text-xs font-semibold text-rp-text hover:border-rp-primary hover:text-rp-primary"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </motion.button>
          </div>
        }
      />

      {error && <ErrorMessage message={error} onRetry={loadMapData} />}

      {activeTrain && (
        <div className="grid gap-3 sm:grid-cols-3">
          <motion.div
            whileHover={{ y: -2 }}
            transition={RP_SPRING_GENTLE}
            className="flex items-center gap-3 rounded-lg border border-rp-border bg-rp-card px-4 py-3 shadow-xs"
          >
            <Gauge className="h-5 w-5 text-rp-primary" />
            <div>
              <p className="text-[11px] font-semibold uppercase text-rp-muted">
                Current Speed
              </p>
              <p className="text-base font-bold text-rp-text tabular-nums">
                <AnimatedCounter value={activeTrain.speedKmph} /> km/h
              </p>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            transition={RP_SPRING_GENTLE}
            className="flex items-center gap-3 rounded-lg border border-rp-border bg-rp-card px-4 py-3 shadow-xs"
          >
            <MapPin className="h-5 w-5 text-rp-secondary" />
            <div>
              <p className="text-[11px] font-semibold uppercase text-rp-muted">
                Next Stop
              </p>
              <p className="text-sm font-bold text-rp-text">
                {activeTrain.nextStation} (PF {activeTrain.nextStationPlatform})
              </p>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            transition={RP_SPRING_GENTLE}
            className="flex items-center justify-between gap-3 rounded-lg border border-rp-border bg-rp-card px-4 py-3 shadow-xs"
          >
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-rp-primary" />
              <div>
                <p className="text-[11px] font-semibold uppercase text-rp-muted">
                  Expected Final ETA
                </p>
                <p className="text-base font-bold text-rp-text tabular-nums">
                  {activeTrain.predictedEta}
                </p>
              </div>
            </div>
            <StatusBadge status={activeTrain.status} />
          </motion.div>
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-rp-border bg-rp-card p-8">
          <LoadingSpinner label="Loading live route and station timeline..." />
        </div>
      ) : (
        activeTrain && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left: Route Polyline Map */}
            <div className="relative overflow-hidden rounded-xl border border-rp-border bg-rp-card shadow-xs lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rp-border bg-rp-bg px-4 py-2.5 text-xs">
                <span className="font-semibold text-rp-text">
                  Live Route Map ({activeTrain.origin.code} &rarr;{' '}
                  {activeTrain.destination.code})
                </span>
                <div className="flex flex-wrap items-center gap-3 text-rp-muted">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setShowWeatherOverlay((w) => !w)}
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                      showWeatherOverlay
                        ? 'border-rp-primary bg-rp-primary text-white'
                        : 'border-rp-border bg-white text-rp-text hover:border-rp-primary'
                    }`}
                  >
                    <CloudRain className="h-3 w-3" />
                    Weather & Fog
                  </motion.button>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-1 w-4 rounded bg-rp-primary" /> Covered
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 border-t-2 border-dashed border-rp-secondary" />{' '}
                    Upcoming
                  </span>
                </div>
              </div>

              <AnimatePresence>
                {showWeatherOverlay && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden border-b border-amber-200 bg-amber-50 px-4 py-2 text-[11px] text-amber-900"
                  >
                    Weather Radar On: Showing Coastal Rain & Northern Fog speed-cap zones on map. Tap circles for details.
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="relative h-[280px] w-full sm:h-[400px] lg:h-[500px]">
                <MapContainer
                  center={activeTrain.coordinates}
                  zoom={7}
                  scrollWheelZoom
                  className="h-full w-full"
                >
                  <MapCenterController
                    center={activeTrain.coordinates}
                    zoomTrigger={centerTrigger}
                  />
                  <TileLayer
                    attribution="&copy; OpenStreetMap contributors"
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />

                  {showWeatherOverlay &&
                    WEATHER_ZONES.map((zone) => (
                      <Circle
                        key={zone.id}
                        center={zone.center}
                        radius={zone.radius}
                        pathOptions={{
                          color: zone.color,
                          fillColor: zone.color,
                          fillOpacity: 0.16,
                          weight: 1.5,
                        }}
                      >
                        <Popup>
                          <div className="text-xs">
                            <p className="font-semibold">{zone.name}</p>
                            <p>{zone.condition}</p>
                            <p className="text-rp-muted">{zone.impact}</p>
                          </div>
                        </Popup>
                      </Circle>
                    ))}

                  {passedCoords.length >= 2 && (
                    <Polyline
                      positions={passedCoords}
                      pathOptions={{ color: '#145A43', weight: 5, opacity: 0.9 }}
                    />
                  )}

                  {upcomingCoords.length >= 2 && (
                    <Polyline
                      positions={upcomingCoords}
                      pathOptions={{
                        color: '#287D70',
                        weight: 4,
                        dashArray: '8 8',
                        opacity: 0.85,
                      }}
                    />
                  )}

                  {stopsWithCoords
                    .filter((s) => Array.isArray(s.coordinates))
                    .map((stop) => (
                      <CircleMarker
                        key={stop.code}
                        center={stop.coordinates}
                        radius={stop.state === 'current' ? 7 : 5}
                        pathOptions={{
                          color: stop.state === 'passed' ? '#145A43' : '#287D70',
                          weight: 2,
                          fillColor: '#FFFFFF',
                          fillOpacity: 1,
                        }}
                      >
                        <Popup>
                          <div className="text-xs">
                            <p className="font-semibold">
                              {stop.name} ({stop.code})
                            </p>
                            <p>
                              Platform {stop.platform} &middot; {stop.actualOrEta}
                            </p>
                          </div>
                        </Popup>
                      </CircleMarker>
                    ))}

                  <Marker position={activeTrain.coordinates} icon={TRAIN_ICON}>
                    <Popup>
                      <div className="space-y-1 text-xs">
                        <p className="font-semibold">
                          {activeTrain.trainNumber} &middot; {activeTrain.name}
                        </p>
                        <p>
                          Near {activeTrain.currentStation} &middot;{' '}
                          {activeTrain.speedKmph} km/h
                        </p>
                      </div>
                    </Popup>
                  </Marker>
                </MapContainer>

                {/* Floating Center-on-Train Button */}
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => setCenterTrigger((c) => c + 1)}
                  title="Center map on train"
                  className="absolute right-3 bottom-5 z-[400] flex h-10 w-10 items-center justify-center rounded-full border border-rp-border bg-white text-rp-primary shadow-md transition-colors hover:bg-rp-bg"
                >
                  <LocateFixed className="h-5 w-5" />
                </motion.button>
              </div>
            </div>

            {/* Right: "Where is My Train" Vertical Live Track Timeline */}
            <div className="flex flex-col overflow-hidden rounded-xl border border-rp-border bg-rp-card shadow-xs lg:col-span-5">
              <div className="border-b border-rp-border bg-rp-primary px-4 py-3 text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <motion.span
                      animate={{ x: [0, 3, 0] }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      <TrainFront className="h-4 w-4" />
                    </motion.span>
                    <span className="text-sm font-semibold">
                      Live Train Running Status
                    </span>
                  </div>
                  <span className="rounded bg-white/15 px-2 py-0.5 text-[11px] font-medium">
                    {activeTrain.updatedAt}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-emerald-100">
                    Near <strong>{activeTrain.currentStation}</strong> &middot;{' '}
                    {activeTrain.nextStationDistanceKm} km to {activeTrain.nextStation}
                  </p>
                  <span
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
                      recoveryDelta < 0
                        ? 'bg-emerald-900/50 text-emerald-100'
                        : recoveryDelta > 0
                          ? 'bg-amber-500/20 text-amber-100'
                          : 'bg-white/15 text-white'
                    }`}
                  >
                    {recoveryDelta < 0 ? (
                      <>
                        <TrendingDown className="h-3 w-3" />
                        Recovering {Math.abs(recoveryDelta)} min
                      </>
                    ) : recoveryDelta > 0 ? (
                      <>
                        <TrendingUp className="h-3 w-3" />
                        +{recoveryDelta} min Crossing/Congestion
                      </>
                    ) : (
                      'Holding Schedule'
                    )}
                  </span>
                </div>
              </div>

              {/* Station Arrival Wake-Up Alarm */}
              <div className="border-b border-rp-border bg-rp-bg px-4 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 font-medium text-rp-text">
                    <motion.span
                      animate={alarmActive ? { rotate: [-12, 12, -12, 0] } : undefined}
                      transition={{ duration: 0.7, repeat: Infinity, repeatDelay: 2 }}
                    >
                      <BellRing className="h-3.5 w-3.5 text-rp-primary" />
                    </motion.span>
                    <span>Station Alarm:</span>
                    <select
                      value={alarmStation}
                      onChange={(e) => setAlarmStation(e.target.value)}
                      className="rounded border border-rp-border bg-white px-2 py-1 text-xs"
                    >
                      {stopsWithCoords
                        .filter((s) => s.state !== 'passed')
                        .map((s) => (
                          <option key={s.code} value={s.code}>
                            {s.name} ({s.code})
                          </option>
                        ))}
                    </select>
                    <select
                      value={alarmLeadMins}
                      onChange={(e) => setAlarmLeadMins(Number(e.target.value))}
                      className="rounded border border-rp-border bg-white px-1.5 py-1 text-xs"
                    >
                      <option value={10}>10m prior</option>
                      <option value={15}>15m prior</option>
                      <option value={30}>30m prior</option>
                    </select>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={toggleAlarm}
                    className={`rounded px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      alarmActive
                        ? 'bg-rp-primary text-white'
                        : 'border border-rp-border bg-white text-rp-text hover:border-rp-primary'
                    }`}
                  >
                    {alarmActive ? 'Alarm On' : 'Set Alarm'}
                  </motion.button>
                </div>
                <AnimatePresence>
                  {alarmMessage && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="mt-1.5 text-[11px] font-medium text-rp-primary"
                    >
                      {alarmMessage}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              <div className="max-h-[465px] divide-y divide-rp-border overflow-y-auto px-4 py-2">
                {stopsWithCoords.map((stop, idx) => {
                  const isPassed = stop.state === 'passed';
                  const isCurrent = stop.state === 'current';
                  const isLast = idx === stopsWithCoords.length - 1;
                  const isDelayed =
                    stop.actualOrEta &&
                    stop.scheduled &&
                    stop.actualOrEta !== stop.scheduled &&
                    !stop.statusText?.toLowerCase().includes('on time');

                  return (
                    <motion.div
                      key={stop.code}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.3), ease: RP_EASE }}
                      className={`relative flex items-stretch gap-3.5 py-3.5 ${
                        isCurrent ? ' -mx-4 bg-emerald-50/60 px-4' : ''
                      }`}
                    >
                      {/* Vertical Track Bar */}
                      <div className="relative flex w-6 shrink-0 flex-col items-center">
                        {/* Top segment */}
                        {idx > 0 && (
                          <span
                            className={`absolute -top-3.5 h-5 w-2 ${
                              isPassed || isCurrent
                                ? 'bg-rp-primary'
                                : 'bg-rp-border'
                            }`}
                          />
                        )}
                        {/* Bottom segment */}
                        {!isLast && (
                          <span
                            className={`absolute top-4 bottom-[-14px] w-2 ${
                              isPassed ? 'bg-rp-primary' : 'bg-rp-border'
                            }`}
                          />
                        )}

                        {/* Node or Live Train Icon */}
                        {isCurrent ? (
                          <span className="relative z-10 flex h-7 w-7 items-center justify-center">
                            <motion.span
                              animate={{ scale: [1, 1.55, 1], opacity: [0.55, 0, 0.55] }}
                              transition={{ duration: 1.8, repeat: Infinity }}
                              className="absolute inset-0 rounded-full bg-rp-primary"
                            />
                            <motion.span
                              animate={{ y: [0, -1.5, 0] }}
                              transition={{ duration: 1.5, repeat: Infinity }}
                              className="relative flex h-7 w-7 items-center justify-center rounded-full border-2 border-rp-primary bg-white text-rp-primary shadow-sm"
                            >
                              <TrainFront className="h-4 w-4" />
                            </motion.span>
                          </span>
                        ) : (
                          <span
                            className={`relative z-10 mt-0.5 h-3.5 w-3.5 rounded-full border-2 ${
                              isPassed
                                ? 'border-rp-primary bg-white'
                                : 'border-rp-muted bg-white'
                            }`}
                          />
                        )}
                      </div>

                      {/* Station Info */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold text-rp-text">
                            {stop.name}
                          </p>
                          <span className="rounded border border-rp-border bg-rp-bg px-1.5 py-0.5 text-[10px] font-semibold text-rp-muted">
                            PF {stop.platform}
                          </span>
                        </div>

                        <p
                          className={`mt-0.5 text-xs font-medium ${
                            isDelayed
                              ? 'text-rp-danger'
                              : isPassed || isCurrent
                                ? 'text-rp-primary'
                                : 'text-rp-muted'
                          }`}
                        >
                          {stop.statusText}
                          {isDelayed && stop.scheduled && (
                            <span className="ml-1.5 text-rp-muted line-through">
                              {stop.scheduled}
                            </span>
                          )}
                        </p>
                      </div>

                      {/* Right Time & Relative Status */}
                      <div className="shrink-0 text-right">
                        <p
                          className={`text-sm font-bold tabular-nums ${
                            isDelayed
                              ? 'text-rp-danger'
                              : isCurrent
                                ? 'text-rp-primary'
                                : 'text-rp-text'
                          }`}
                        >
                          {stop.actualOrEta}
                        </p>
                        <p className="mt-0.5 text-[11px] text-rp-muted">
                          {stop.relativeNote || `Sched ${stop.scheduled}`}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}
