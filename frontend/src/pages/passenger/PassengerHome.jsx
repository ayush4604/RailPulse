import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
} from 'lucide-react';
import { StatusBadge, LoadingSpinner, ErrorMessage } from '../../components';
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

export default function PassengerHome() {
  const navigate = useNavigate();
  const [searchMode, setSearchMode] = useState('number');
  const [fromStation, setFromStation] = useState('New Delhi (NDLS)');
  const [toStation, setToStation] = useState('Mumbai Central (MMCT)');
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
    setLocationStatus('Checking your location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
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
  };

  return (
    <div className="space-y-6 animate-rp-fade-up">
      {/* Simple Open Welcome Banner (No Login Required) */}
      <section className="rounded-xl bg-rp-primary px-6 py-6 text-white shadow-xs">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
              Free & Open Railway Guide &middot; No Login Needed
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Check Where Your Train Is — Right Now
            </h1>
            <p className="mt-1 text-sm text-emerald-100">
              See live train location, expected arrival time, and platform number in one tap.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
            <Link
              to="/map"
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-white px-4 py-2.5 text-xs font-semibold text-rp-primary transition-transform hover:scale-[1.02] hover:bg-emerald-50 sm:w-auto"
            >
              <Navigation className="h-4 w-4" />
              See Train on Map
            </Link>
            <Link
              to="/stations"
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-emerald-300/40 bg-rp-primary-dark/60 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-rp-primary-dark sm:w-auto"
            >
              <Building2 className="h-4 w-4" />
              Check Station Platform
            </Link>
          </div>
        </div>
      </section>

      {/* Location Permission Banner (Optional — Prioritizes Current City Trains) */}
      <section className="rounded-xl border border-rp-border bg-rp-card p-4 shadow-xs">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-rp-primary">
              <LocateFixed className="h-4 w-4" />
            </div>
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
            <button
              type="button"
              onClick={handleRequestLocation}
              className="inline-flex items-center gap-1.5 rounded-md bg-rp-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-rp-primary-dark"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              Use My Location
            </button>
            {stations.slice(0, 4).map((st) => (
              <button
                key={st.code}
                type="button"
                onClick={() => handleSelectCity(st)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  userCity?.code === st.code
                    ? 'bg-emerald-100 text-rp-primary font-semibold'
                    : 'border border-rp-border bg-rp-bg text-rp-text hover:border-rp-primary'
                }`}
              >
                {st.name.split(' ')[0]}
              </button>
            ))}
            {userCity && (
              <button
                type="button"
                onClick={handleClearCity}
                aria-label="Clear city filter"
                className="inline-flex items-center gap-1 rounded-md border border-rp-border px-2 py-1.5 text-xs text-rp-muted hover:text-rp-text"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Step 1: Simple Train Finder */}
      <section className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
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

          <div className="inline-flex rounded-md border border-rp-border bg-rp-bg p-1">
            <button
              type="button"
              onClick={() => setSearchMode('number')}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                searchMode === 'number'
                  ? 'bg-rp-card text-rp-primary shadow-xs'
                  : 'text-rp-muted hover:text-rp-text'
              }`}
            >
              By Train Number
            </button>
            <button
              type="button"
              onClick={() => setSearchMode('route')}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                searchMode === 'route'
                  ? 'bg-rp-card text-rp-primary shadow-xs'
                  : 'text-rp-muted hover:text-rp-text'
              }`}
            >
              Between Two Stations
            </button>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="mt-4">
          {searchMode === 'number' ? (
            <div className="flex flex-col gap-3 sm:flex-row">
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
              <button
                type="submit"
                className="rounded-md bg-rp-primary px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-rp-primary-dark"
              >
                Check Train Status
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-12">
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
                <button
                  type="button"
                  onClick={swapStations}
                  aria-label="Swap stations"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-rp-border bg-rp-bg text-rp-primary hover:bg-rp-card"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </button>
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
                <button
                  type="submit"
                  className="w-full rounded-md bg-rp-primary px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-rp-primary-dark"
                >
                  Show Trains
                </button>
              </div>
            </div>
          )}
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-rp-muted">Popular routes:</span>
          {POPULAR_ROUTES.map((route) => (
            <button
              key={route.label}
              type="button"
              onClick={() => {
                setSearchMode('route');
                setFromStation(route.from);
                setToStation(route.to);
              }}
              className="rounded-full border border-rp-border bg-rp-bg px-2.5 py-1 text-xs font-medium text-rp-text transition-colors hover:border-rp-primary hover:text-rp-primary"
            >
              {route.label}
            </button>
          ))}
        </div>
      </section>

      {error && <ErrorMessage message={error} onRetry={loadDashboard} />}

      {loading ? (
        <LoadingSpinner label="Getting live train updates..." />
      ) : (
        <>
          {/* Step 2: Pinned Train Live Status (Most Important Info) */}
          {pinnedTrain && (
            <section className="space-y-3">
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
                    <span className="h-2 w-2 rounded-full bg-rp-primary animate-rp-beacon" />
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
                    <Link
                      to="/map"
                      className="inline-flex items-center gap-1.5 rounded-md bg-rp-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-rp-primary-dark"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      See on Map
                    </Link>
                    <Link
                      to={`/trains/${pinnedTrain.trainNumber}`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-rp-border bg-rp-bg px-3.5 py-2 text-xs font-semibold text-rp-text hover:border-rp-primary hover:text-rp-primary"
                    >
                      All Stops & Empty Seats
                    </Link>
                  </div>
                </div>

                {/* 3 Simple Question-Answer Cards */}
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  <div className="rounded-lg border border-rp-border bg-rp-bg/50 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
                      Next Station & Platform
                    </p>
                    <p className="mt-1 text-base font-semibold text-rp-text">
                      {pinnedTrain.nextStation} (Platform {pinnedTrain.nextStationPlatform})
                    </p>
                    <p className="mt-1 text-xs font-medium text-rp-primary">
                      Reaching in about {pinnedTrain.nextStationEtaMins} mins
                    </p>
                  </div>

                  <div className="rounded-lg border border-rp-border bg-rp-bg/50 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
                      When Will It Reach ({pinnedTrain.destination.code})?
                    </p>
                    <p className="mt-1 text-base font-semibold text-rp-text tabular-nums">
                      {pinnedTrain.predictedEta}{' '}
                      <span className="text-xs font-normal text-rp-muted">
                        ({pinnedTrain.remainingMinutes} min left)
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-rp-muted">
                      Likely window: <strong className="text-rp-text">{pinnedTrain.etaRange}</strong>
                    </p>
                  </div>

                  <div className="rounded-lg border border-rp-border bg-rp-bg/50 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
                      Where Is It Now?
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-base font-semibold text-rp-text tabular-nums">
                      <Gauge className="h-4 w-4 text-rp-secondary" />
                      {pinnedTrain.speedKmph} km/h
                    </p>
                    <p className="mt-1 text-xs text-rp-muted">
                      Just crossed: {pinnedTrain.lastStationCrossed}
                    </p>
                  </div>
                </div>

                {/* Simple Route Progress with Animated Track Bar */}
                <div className="mt-5 border-t border-rp-border pt-4">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-semibold uppercase tracking-wider text-rp-muted">
                      Journey Progress
                    </span>
                    <span className="font-medium text-rp-primary tabular-nums">
                      {Math.round(
                        (pinnedTrain.distanceCoveredKm / pinnedTrain.totalDistanceKm) * 100
                      )}
                      % Completed ({pinnedTrain.distanceCoveredKm} of{' '}
                      {pinnedTrain.totalDistanceKm} km)
                    </span>
                  </div>

                  {/* Visual Animated Track Bar */}
                  <div className="relative mb-4 h-2.5 w-full rounded-full bg-rp-bg border border-rp-border">
                    <div
                      className="rp-track-fill h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (pinnedTrain.distanceCoveredKm / pinnedTrain.totalDistanceKm) * 100
                          )
                        )}%`,
                      }}
                    />
                    <div
                      className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-700"
                      style={{
                        left: `${Math.min(
                          97,
                          Math.max(
                            3,
                            Math.round(
                              (pinnedTrain.distanceCoveredKm / pinnedTrain.totalDistanceKm) * 100
                            )
                          )
                        )}%`,
                      }}
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-rp-primary bg-white text-rp-primary shadow-sm animate-rp-train">
                        <TrainFront className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {pinnedTrain.stops
                      ?.filter((s) => s.isMajor)
                      .map((stop) => (
                        <div
                          key={stop.code}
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
                            <span
                              className={`h-2.5 w-2.5 rounded-full ${
                                stop.state === 'current'
                                  ? 'bg-rp-primary animate-rp-beacon'
                                  : stop.state === 'passed'
                                    ? 'bg-rp-secondary'
                                    : 'bg-slate-300'
                              }`}
                            />
                          </div>
                          <p className="mt-1 text-[11px] text-rp-muted tabular-nums">
                            {stop.actualOrEta}
                          </p>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Optional Ticket (PNR) Pinning — No Account Needed */}
          <section className="rounded-xl border border-rp-border bg-rp-card p-4 shadow-xs">
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-rp-primary">
                  <Ticket className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-rp-text">
                    Have a Ticket? Enter 10-Digit PNR (Optional)
                  </h2>
                  <p className="text-xs text-rp-muted">
                    Automatically shows your train, coach, and seat number above.
                  </p>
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
                <button
                  type="submit"
                  className="rounded-md bg-rp-primary px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rp-primary-dark"
                >
                  Show My Train
                </button>
                <button
                  type="button"
                  onClick={() => handlePinPnr(null, '2849103841')}
                  className="rounded border border-rp-border bg-rp-bg px-2 py-1 text-[11px] font-medium text-rp-text hover:border-rp-primary"
                >
                  Try Sample 12952
                </button>
              </form>
            </div>
            {pnrError && <p className="mt-2 text-xs text-rp-danger">{pnrError}</p>}
          </section>

          {/* Other Popular Trains */}
          <section className="space-y-3">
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

            <div className="grid gap-4 md:grid-cols-3">
              {followedTrains.map((train) => {
                const isNearby = trainMatchesCity(train, userCity);
                return (
                  <div
                    key={train.id}
                    className="rp-card-interactive flex flex-col justify-between rounded-lg border border-rp-border bg-rp-card p-4 shadow-xs"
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
                </div>
                );
              })}
            </div>
          </section>

          {/* 24x7 Helpline Banner */}
          <section className="flex flex-col items-start justify-between gap-3 rounded-xl border border-rp-border bg-rp-card p-4 shadow-xs sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-rp-danger">
                <PhoneCall className="h-5 w-5" />
              </div>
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
          </section>
        </>
      )}
    </div>
  );
}
