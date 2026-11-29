import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  ArrowLeftRight,
  MapPin,
  Gauge,
  TrainFront,
  ChevronRight,
  Building2,
  PhoneCall,
  Navigation,
  Ticket,
  Wifi,
  LocateFixed,
  X,
  Calendar,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import {
  StatusBadge,
  LoadingSpinner,
  ErrorMessage,
  SegmentedPillGroup,
  StaggerContainer,
  StaggerItem,
  ScrollReveal,
  AnimatedCounter,
  AnimatedTrainTrack,
  FeatureVisualExplainer,
  DelayRecoveryVisual,
} from '../../components';
import { RP_EASE, RP_SPRING_GENTLE } from '../../components/motion/MotionPrimitives';
import { railService } from '../../services/railService';
import {
  findNearestStation,
  getSavedUserCity,
  saveUserCity,
  trainMatchesCity,
} from '../../utils/locationHelper';

const PINNED_PNR_KEY = 'railpulse_pinned_pnr';

const POPULAR_ROUTES = [
  { label: 'Delhi to Mumbai', from: 'New Delhi (NDLS)', to: 'Mumbai Central (MMCT)' },
  { label: 'Ahmedabad to Mumbai', from: 'Ahmedabad (ADI)', to: 'Mumbai Central (MMCT)' },
  { label: 'Gandhinagar to Mumbai', from: 'Gandhinagar (GNC)', to: 'Mumbai Central (MMCT)' },
];

const SEARCH_MODES = [
  { value: 'number', label: 'By Train Number' },
  { value: 'route', label: 'Between Two Stations' },
];

export default function PassengerHome() {
  const navigate = useNavigate();
  const [searchMode, setSearchMode] = useState('number');
  const [fromStation, setFromStation] = useState('New Delhi (NDLS)');
  const [toStation, setToStation] = useState('Mumbai Central (MMCT)');
  const [swapCount, setSwapCount] = useState(0);
  const [journeyDate, setJourneyDate] = useState(() =>
    new Date().toISOString().split('T')[0]
  );
  const [trainQuery, setTrainQuery] = useState('12952');

  const [trains, setTrains] = useState([]);
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userCity, setUserCity] = useState(() => getSavedUserCity());
  const [locationStatus, setLocationStatus] = useState('');
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [pnrInput, setPnrInput] = useState('');
  const [pnrError, setPnrError] = useState('');
  const [pinnedPnr, setPinnedPnr] = useState(() => {
    try {
      const saved = localStorage.getItem(PINNED_PNR_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [cacheTimestamp, setCacheTimestamp] = useState(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [trainData, stationData] = await Promise.all([
        railService.getTrains(''),
        railService.getStations(''),
      ]);
      setTrains(trainData);
      setStations(stationData);
      setCacheTimestamp(railService.getOfflineCacheTimestamp());
    } catch (err) {
      setError(err.message || 'Could not load train information.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus('Location is not supported by your browser. Pick a city below.');
      return;
    }
    setDetectingLocation(true);
    setLocationStatus('Checking your location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDetectingLocation(false);
        const nearest = findNearestStation(
          [pos.coords.latitude, pos.coords.longitude],
          stations
        );
        if (nearest) {
          const cityObj = {
            code: nearest.code,
            name: nearest.name,
            distanceKm: nearest.distanceKm,
          };
          setUserCity(cityObj);
          saveUserCity(cityObj);
          setLocationStatus(
            `Showing trains near ${nearest.name} (${nearest.code}) first.`
          );
        }
      },
      () => {
        setDetectingLocation(false);
        setLocationStatus(
          'Location permission not granted. Showing all trains — or tap a city below.'
        );
      },
      { timeout: 8000 }
    );
  };

  const handleSelectCity = (station) => {
    const cityObj = { code: station.code, name: station.name };
    setUserCity(cityObj);
    saveUserCity(cityObj);
    setLocationStatus(`Showing trains near ${station.name} (${station.code}) first.`);
  };

  const handleClearCity = () => {
    setUserCity(null);
    saveUserCity(null);
    setLocationStatus('');
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handlePinPnr = async (e, overridePnr) => {
    if (e) e.preventDefault();
    setPnrError('');
    try {
      const result = await railService.lookupPnr(overridePnr || pnrInput);
      setPinnedPnr(result);
      localStorage.setItem(PINNED_PNR_KEY, JSON.stringify(result));
      setPnrInput(result.pnr);
    } catch (err) {
      setPnrError(err.message);
    }
  };

  const pinnedTrainNumber = pinnedPnr?.trainNumber || '12952';
  const pinnedTrain =
    trains.find((t) => t.trainNumber === pinnedTrainNumber) || trains[0] || null;
  const followedTrains = [...trains]
    .filter((t) => t.trainNumber !== pinnedTrain?.trainNumber)
    .sort((a, b) => {
      const aMatch = trainMatchesCity(a, userCity) ? 0 : 1;
      const bMatch = trainMatchesCity(b, userCity) ? 0 : 1;
      return aMatch - bMatch;
    })
    .slice(0, 3);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchMode === 'number') {
      navigate(`/search?q=${encodeURIComponent(trainQuery)}`);
    } else {
      navigate(
        `/search?from=${encodeURIComponent(fromStation)}&to=${encodeURIComponent(toStation)}&date=${encodeURIComponent(journeyDate)}`
      );
    }
  };

  const swapStations = () => {
    setFromStation(toStation);
    setToStation(fromStation);
    setSwapCount((c) => c + 1);
  };

  return (
    <div className="space-y-6">
      {/* Simple Open Welcome Banner (No Login Required) */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: RP_EASE }}
        className="relative overflow-hidden rounded-xl bg-rp-primary px-6 py-6 text-white shadow-xs"
      >
        <div className="relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-200">
              <motion.span
                animate={{ scale: [1, 1.4, 1], opacity: [0.7, 1, 0.7] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                className="h-2 w-2 rounded-full bg-emerald-300"
              />
              Free & Open Railway Guide &middot; No Login Needed
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Check Where Your Train Is — Right Now
            </h1>
            <p className="mt-1 text-sm text-emerald-100">
              See live train location, true arrival window, and platform number in one tap.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/map"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-white px-4 py-2.5 text-xs font-semibold text-rp-primary transition-colors hover:bg-emerald-50 sm:w-auto"
              >
                <Navigation className="h-4 w-4" />
                See Train on Map
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/stations"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-emerald-300/40 bg-rp-primary-dark/60 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-rp-primary-dark sm:w-auto"
              >
                <Building2 className="h-4 w-4" />
                Check Station Platform
              </Link>
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* Location Permission Banner (Optional — Prioritizes Current City Trains) */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.06, ease: RP_EASE }}
        className="rounded-xl border border-rp-border bg-rp-card p-4 shadow-xs"
      >
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="flex items-start gap-2.5">
            <motion.div
              animate={detectingLocation ? { scale: [1, 1.15, 1] } : undefined}
              transition={{ duration: 0.9, repeat: Infinity }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-rp-primary"
            >
              <LocateFixed className="h-4 w-4" />
            </motion.div>
            <div>
              <h2 className="text-sm font-semibold text-rp-text">
                {userCity
                  ? `Showing Trains Near ${userCity.name} (${userCity.code}) First`
                  : 'See Trains Near Your Current City First'}
              </h2>
              <p className="text-xs text-rp-muted">
                {locationStatus ||
                  'Allow location (optional) or tap your city to see nearby trains first.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={handleRequestLocation}
              className="inline-flex items-center gap-1.5 rounded-md bg-rp-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-rp-primary-dark"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              Use My Location
            </motion.button>
            {stations.slice(0, 4).map((st) => (
              <motion.button
                key={st.code}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => handleSelectCity(st)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  userCity?.code === st.code
                    ? 'bg-emerald-100 text-rp-primary font-semibold'
                    : 'border border-rp-border bg-rp-bg text-rp-text hover:border-rp-primary'
                }`}
              >
                {st.name.split(' ')[0]}
              </motion.button>
            ))}
            <AnimatePresence>
              {userCity && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  type="button"
                  onClick={handleClearCity}
                  aria-label="Clear city filter"
                  className="inline-flex items-center gap-1 rounded-md border border-rp-border px-2 py-1.5 text-xs text-rp-muted hover:text-rp-text"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.section>

      {/* Step 1: Simple Train Finder */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1, ease: RP_EASE }}
        className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-rp-border pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-rp-text">
              <Search className="h-4 w-4 text-rp-primary" />
              1. Find Any Train
            </h2>
            <p className="mt-0.5 text-xs text-rp-muted">
              Type your 5-digit train number (like 12952) or pick your stations.
            </p>
          </div>

          <SegmentedPillGroup
            options={SEARCH_MODES}
            value={searchMode}
            onChange={setSearchMode}
            layoutId="homeSearchModePill"
            variant="box"
          />
        </div>

        <form onSubmit={handleSearchSubmit} className="mt-4 overflow-hidden">
          <AnimatePresence mode="wait">
            {searchMode === 'number' ? (
              <motion.div
                key="mode-number"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={{ duration: 0.2, ease: RP_EASE }}
                className="flex flex-col gap-3 sm:flex-row"
              >
                <div className="relative flex-1">
                  <TrainFront className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-rp-muted" />
                  <input
                    type="text"
                    value={trainQuery}
                    onChange={(e) => setTrainQuery(e.target.value)}
                    placeholder="Type train number (e.g. 12952) or train name..."
                    className="w-full rounded-md border border-rp-border bg-rp-bg/50 py-2.5 pl-9 pr-3 text-sm text-rp-text focus:border-rp-primary focus:bg-white focus:outline-none"
                  />
                </div>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  className="rounded-md bg-rp-primary px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-rp-primary-dark"
                >
                  Check Train Status
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key="mode-route"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2, ease: RP_EASE }}
                className="grid grid-cols-1 items-end gap-3 md:grid-cols-12"
              >
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-rp-muted">
                    From Station
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-rp-primary" />
                    <input
                      type="text"
                      value={fromStation}
                      onChange={(e) => setFromStation(e.target.value)}
                      className="w-full rounded-md border border-rp-border bg-rp-bg/50 py-2 pl-9 pr-3 text-sm text-rp-text focus:border-rp-primary focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-center md:col-span-1">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={swapStations}
                    aria-label="Swap stations"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-rp-border bg-rp-bg text-rp-primary hover:bg-rp-card"
                  >
                    <motion.span
                      animate={{ rotate: swapCount * 180 }}
                      transition={{ duration: 0.3, ease: RP_EASE }}
                      className="flex items-center justify-center"
                    >
                      <ArrowLeftRight className="h-4 w-4" />
                    </motion.span>
                  </motion.button>
                </div>

                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-rp-muted">
                    To Station
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-rp-secondary" />
                    <input
                      type="text"
                      value={toStation}
                      onChange={(e) => setToStation(e.target.value)}
                      className="w-full rounded-md border border-rp-border bg-rp-bg/50 py-2 pl-9 pr-3 text-sm text-rp-text focus:border-rp-primary focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-rp-muted">
                    Journey Date
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-rp-muted" />
                    <input
                      type="date"
                      value={journeyDate}
                      onChange={(e) => setJourneyDate(e.target.value)}
                      className="w-full rounded-md border border-rp-border bg-rp-bg/50 py-2 pl-9 pr-3 text-sm text-rp-text focus:border-rp-primary focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.97 }}
                    className="w-full rounded-md bg-rp-primary px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-rp-primary-dark"
                  >
                    Show Trains
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-rp-muted">Popular routes:</span>
          {POPULAR_ROUTES.map((route) => (
            <motion.button
              key={route.label}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                setSearchMode('route');
                setFromStation(route.from);
                setToStation(route.to);
              }}
              className="rounded-full border border-rp-border bg-rp-bg px-2.5 py-1 text-xs font-medium text-rp-text transition-colors hover:border-rp-primary hover:text-rp-primary"
            >
              {route.label}
            </motion.button>
          ))}
        </div>
      </motion.section>

      {error && <ErrorMessage message={error} onRetry={loadDashboard} />}

      {loading ? (
        <LoadingSpinner label="Getting live train updates..." />
      ) : (
        <>
          {/* Step 2: Pinned Train Live Status (Most Important Info) */}
          {pinnedTrain && (
            <ScrollReveal className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-rp-text">
                    2. Live Status of Your Train
                  </h2>
                  <p className="text-xs text-rp-muted">
                    Easy summary: where the train is, when it will reach, and which platform.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {cacheTimestamp && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-rp-border bg-rp-card px-2.5 py-0.5 text-[11px] font-medium text-rp-muted">
                      <Wifi className="h-3 w-3 text-rp-secondary" />
                      Saved for Offline Use
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-rp-primary">
                    <motion.span
                      animate={{ scale: [1, 1.7, 1], opacity: [0.8, 0.2, 0.8] }}
                      transition={{ duration: 1.8, repeat: Infinity }}
                      className="h-2 w-2 rounded-full bg-rp-primary"
                    />
                    Running Live
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs transition-shadow hover:shadow-sm">
                <div className="flex flex-col justify-between gap-4 border-b border-rp-border pb-4 md:flex-row md:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-rp-primary px-2 py-0.5 text-xs font-bold text-white">
                        {pinnedTrain.trainNumber}
                      </span>
                      <h3 className="text-lg font-semibold text-rp-text">
                        {pinnedTrain.name}
                      </h3>
                      <StatusBadge
                        status={pinnedTrain.status}
                        label={
                          pinnedTrain.delayMinutes > 0
                            ? `${pinnedTrain.delayMinutes} mins late`
                            : 'On Time'
                        }
                      />
                    </div>
                    <p className="mt-1 text-xs text-rp-muted">
                      {pinnedTrain.origin.name} ({pinnedTrain.origin.code}) &rarr;{' '}
                      {pinnedTrain.destination.name} ({pinnedTrain.destination.code})
                      {pinnedPnr
                        ? ` • Ticket ${pinnedPnr.pnr} • Coach ${pinnedPnr.coach}, Seat ${pinnedPnr.seat}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <motion.div whileTap={{ scale: 0.96 }}>
                      <Link
                        to="/map"
                        className="inline-flex items-center gap-1.5 rounded-md bg-rp-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-rp-primary-dark"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        See on Map
                      </Link>
                    </motion.div>
                    <motion.div whileTap={{ scale: 0.96 }}>
                      <Link
                        to={`/trains/${pinnedTrain.trainNumber}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-rp-border bg-rp-bg px-3.5 py-2 text-xs font-semibold text-rp-text hover:border-rp-primary hover:text-rp-primary"
                      >
                        All Stops & Empty Seats
                      </Link>
                    </motion.div>
                  </div>
                </div>

                {/* 3 Simple Question-Answer Cards */}
                <StaggerContainer className="mt-4 grid gap-4 md:grid-cols-3">
                  <StaggerItem>
                    <motion.div
                      whileHover={{ y: -2 }}
                      transition={RP_SPRING_GENTLE}
                      className="h-full rounded-lg border border-rp-border bg-rp-bg/50 p-4"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
                        Next Station & Platform
                      </p>
                      <p className="mt-1 text-base font-semibold text-rp-text">
                        {pinnedTrain.nextStation} (Platform {pinnedTrain.nextStationPlatform})
                      </p>
                      <p className="mt-1 text-xs font-medium text-rp-primary">
                        Reaching in about{' '}
                        <AnimatedCounter value={pinnedTrain.nextStationEtaMins} /> mins
                      </p>
                    </motion.div>
                  </StaggerItem>

                  <StaggerItem>
                    <motion.div
                      whileHover={{ y: -2 }}
                      transition={RP_SPRING_GENTLE}
                      className="h-full rounded-lg border border-rp-border bg-rp-bg/50 p-4"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
                        When Will It Reach ({pinnedTrain.destination.code})?
                      </p>
                      <p className="mt-1 text-base font-semibold text-rp-text tabular-nums">
                        {pinnedTrain.predictedEta}{' '}
                        <span className="text-xs font-normal text-rp-muted">
                          (<AnimatedCounter value={pinnedTrain.remainingMinutes} /> min left)
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-rp-muted">
                        Likely window:{' '}
                        <strong className="text-rp-text">{pinnedTrain.etaRange}</strong>
                      </p>
                    </motion.div>
                  </StaggerItem>

                  <StaggerItem>
                    <motion.div
                      whileHover={{ y: -2 }}
                      transition={RP_SPRING_GENTLE}
                      className="h-full rounded-lg border border-rp-border bg-rp-bg/50 p-4"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
                        Where Is It Now?
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-base font-semibold text-rp-text tabular-nums">
                        <Gauge className="h-4 w-4 text-rp-secondary" />
                        <AnimatedCounter value={pinnedTrain.speedKmph} /> km/h
                      </p>
                      <p className="mt-1 text-xs text-rp-muted">
                        Just crossed: {pinnedTrain.lastStationCrossed}
                      </p>
                    </motion.div>
                  </StaggerItem>
                </StaggerContainer>

                {/* Animated Train Journey Track */}
                <AnimatedTrainTrack
                  origin={pinnedTrain.origin}
                  destination={pinnedTrain.destination}
                  currentStation={pinnedTrain.currentStation}
                  nextStation={pinnedTrain.nextStation}
                  distanceCoveredKm={pinnedTrain.distanceCoveredKm}
                  totalDistanceKm={pinnedTrain.totalDistanceKm}
                  speedKmph={pinnedTrain.speedKmph}
                />

                {/* Visual Time Comparison Strip */}
                <DelayRecoveryVisual
                  scheduledArrival={pinnedTrain.scheduledArrival}
                  baselineEta={pinnedTrain.baselineEta}
                  predictedEta={pinnedTrain.predictedEta}
                  etaRange={pinnedTrain.etaRange}
                  additionalDelayMinutes={pinnedTrain.additionalDelayMinutes}
                />

                {/* Major Station Checkpoints */}
                <StaggerContainer inView className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {pinnedTrain.stops
                    ?.filter((s) => s.isMajor)
                    .map((stop) => (
                      <StaggerItem key={stop.code}>
                        <div
                          className={`rounded-md border p-2.5 text-xs transition-colors ${
                            stop.state === 'current'
                              ? 'border-rp-primary bg-emerald-50/70'
                              : stop.state === 'passed'
                                ? 'border-rp-border bg-rp-bg/60'
                                : 'border-dashed border-rp-border bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-rp-text">{stop.name}</span>
                            <span className="relative flex h-2.5 w-2.5 items-center justify-center">
                              {stop.state === 'current' && (
                                <motion.span
                                  animate={{ scale: [1, 1.9, 1], opacity: [0.6, 0, 0.6] }}
                                  transition={{ duration: 1.8, repeat: Infinity }}
                                  className="absolute inset-0 rounded-full bg-rp-primary"
                                />
                              )}
                              <span
                                className={`relative h-2.5 w-2.5 rounded-full ${
                                  stop.state === 'current'
                                    ? 'bg-rp-primary'
                                    : stop.state === 'passed'
                                      ? 'bg-rp-secondary'
                                      : 'bg-slate-300'
                                }`}
                              />
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-rp-muted tabular-nums">
                            {stop.actualOrEta}
                          </p>
                        </div>
                      </StaggerItem>
                    ))}
                </StaggerContainer>
              </div>
            </ScrollReveal>
          )}

          {/* Optional Ticket (PNR) Pinning — With Simple 3-Step Micro-Visual */}
          <ScrollReveal className="rounded-xl border border-rp-border bg-rp-card p-4 shadow-xs">
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-rp-primary">
                  <Ticket className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-rp-text">
                    Have a Ticket? Enter 10-Digit PNR (Optional)
                  </h2>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-rp-muted">
                    <span className="rounded bg-rp-bg px-1.5 py-0.5 font-medium text-rp-text">
                      1. Type 10 digits
                    </span>
                    <ArrowRight className="h-3 w-3 text-rp-primary" />
                    <span className="rounded bg-rp-bg px-1.5 py-0.5 font-medium text-rp-text">
                      2. Shows your Coach & Seat
                    </span>
                    <ArrowRight className="h-3 w-3 text-rp-primary" />
                    <span className="rounded bg-rp-bg px-1.5 py-0.5 font-medium text-rp-text">
                      3. Locks live tracking above
                    </span>
                  </div>
                </div>
              </div>

              <form onSubmit={(e) => handlePinPnr(e)} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={pnrInput}
                  onChange={(e) => setPnrInput(e.target.value)}
                  placeholder="10-digit PNR (e.g. 2849103841)"
                  className="w-full rounded-md border border-rp-border bg-rp-bg px-3 py-2 text-xs text-rp-text focus:border-rp-primary focus:bg-white focus:outline-none sm:w-56 sm:py-1.5"
                />
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.96 }}
                  className="rounded-md bg-rp-primary px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rp-primary-dark"
                >
                  Show My Train
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handlePinPnr(null, '2849103841')}
                  className="rounded border border-rp-border bg-rp-bg px-2 py-1 text-[11px] font-medium text-rp-text hover:border-rp-primary"
                >
                  Try Sample 12952
                </motion.button>
              </form>
            </div>
            <AnimatePresence>
              {pinnedPnr && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-2 inline-flex items-center gap-1.5 rounded bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-rp-primary"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Ticket {pinnedPnr.pnr} pinned: Train {pinnedPnr.trainNumber} &middot; Coach{' '}
                  {pinnedPnr.coach}, Seat {pinnedPnr.seat}
                </motion.p>
              )}
            </AnimatePresence>
            {pnrError && <p className="mt-2 text-xs text-rp-danger">{pnrError}</p>}
          </ScrollReveal>

          {/* Other Popular Trains */}
          <ScrollReveal className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-rp-text">
                  {userCity
                    ? `Trains Near ${userCity.name} & Other Routes`
                    : 'Other Running Trains'}
                </h2>
                <p className="text-xs text-rp-muted">
                  {userCity
                    ? `Trains passing through ${userCity.name} are shown first`
                    : 'Quick check for other popular trains on this route'}
                </p>
              </div>
              <Link
                to="/search"
                className="text-xs font-semibold text-rp-primary hover:underline"
              >
                See all trains &rarr;
              </Link>
            </div>

            <StaggerContainer inView className="grid gap-4 md:grid-cols-3">
              {followedTrains.map((train) => {
                const isNearby = trainMatchesCity(train, userCity);
                return (
                  <StaggerItem key={train.id}>
                    <motion.div
                      whileHover={{ y: -4, boxShadow: '0 8px 20px rgba(38, 50, 56, 0.08)' }}
                      transition={RP_SPRING_GENTLE}
                      className="flex h-full flex-col justify-between rounded-lg border border-rp-border bg-rp-card p-4 shadow-xs transition-colors hover:border-rp-secondary"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded bg-rp-bg px-2 py-0.5 text-xs font-semibold text-rp-primary">
                              {train.trainNumber}
                            </span>
                            {isNearby && (
                              <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-rp-primary">
                                Near {userCity.code}
                              </span>
                            )}
                          </div>
                          <StatusBadge status={train.status} />
                        </div>
                        <h3 className="mt-2 text-sm font-semibold text-rp-text">
                          {train.name}
                        </h3>
                        <p className="text-xs text-rp-muted">
                          {train.origin.name} &rarr; {train.destination.name}
                        </p>
                      </div>

                      <div className="mt-4 space-y-1 border-t border-rp-border pt-3 text-xs">
                        <div className="flex justify-between">
                          <span className="text-rp-muted">Next Stop:</span>
                          <span className="font-medium text-rp-text">{train.nextStation}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-rp-muted">Expected Arrival:</span>
                          <span className="font-semibold text-rp-text tabular-nums">
                            {train.predictedEta}
                          </span>
                        </div>
                        <div className="pt-2 text-right">
                          <Link
                            to={`/trains/${train.trainNumber}`}
                            className="inline-flex items-center gap-0.5 font-semibold text-rp-primary hover:underline"
                          >
                            Track Train <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </motion.div>
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          </ScrollReveal>

          {/* Visual Interactive Feature Guide for Passengers */}
          <FeatureVisualExplainer cacheSaved={Boolean(cacheTimestamp)} />

          {/* 24x7 Helpline Banner */}
          <ScrollReveal className="flex flex-col items-start justify-between gap-3 rounded-xl border border-rp-border bg-rp-card p-4 shadow-xs sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ rotate: [0, -8, 8, -4, 4, 0] }}
                transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 3 }}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-rp-danger"
              >
                <PhoneCall className="h-5 w-5" />
              </motion.div>
              <div>
                <p className="text-sm font-semibold text-rp-text">
                  Need Help on Your Journey? (24&times;7 Railway Helpline)
                </p>
                <p className="text-xs text-rp-muted">
                  Call toll-free anytime for medical help, security, or platform enquiries.
                </p>
              </div>
            </div>
            <span className="rounded-md bg-rp-danger px-4 py-2 text-sm font-bold text-white">
              Dial 139
            </span>
          </ScrollReveal>
        </>
      )}
    </div>
  );
}
