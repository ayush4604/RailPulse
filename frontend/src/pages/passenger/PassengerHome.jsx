import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowLeftRight,
  MapPin,
  Clock,
  Gauge,
  TrainFront,
  ChevronRight,
  Sun,
  Building2,
  PhoneCall,
  Navigation,
  Calendar,
} from 'lucide-react';
import { StatusBadge, LoadingSpinner, ErrorMessage } from '../../components';
import { railService } from '../../services/railService';

const POPULAR_ROUTES = [
  { label: 'Delhi to Mumbai', from: 'New Delhi (NDLS)', to: 'Mumbai Central (MMCT)' },
  { label: 'Mumbai to Ahmedabad', from: 'Mumbai Central (MMCT)', to: 'Ahmedabad (ADI)' },
  { label: 'Delhi to Varanasi', from: 'New Delhi (NDLS)', to: 'Varanasi (BSB)' },
  { label: 'Bangalore to Chennai', from: 'KSR Bengaluru (SBC)', to: 'MGR Chennai (MAS)' },
];

export default function PassengerHome() {
  const navigate = useNavigate();
  const [searchMode, setSearchMode] = useState('route');
  const [fromStation, setFromStation] = useState('New Delhi (NDLS)');
  const [toStation, setToStation] = useState('Mumbai Central (MMCT)');
  const [trainQuery, setTrainQuery] = useState('12952');
  const [journeyDate, setJourneyDate] = useState('2026-11-29');

  const [trains, setTrains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await railService.getTrains('');
      setTrains(data);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard trains.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const pinnedTrain =
    trains.find((t) => t.trainNumber === '12952') || trains[0] || null;
  const followedTrains = trains.filter((t) =>
    ['12010', '20902', '12926'].includes(t.trainNumber)
  );

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchMode === 'number') {
      navigate(`/search?q=${encodeURIComponent(trainQuery)}`);
    } else {
      navigate(
        `/search?from=${encodeURIComponent(fromStation)}&to=${encodeURIComponent(toStation)}`
      );
    }
  };

  const swapStations = () => {
    setFromStation(toStation);
    setToStation(fromStation);
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-xl bg-rp-primary px-6 py-6 text-white shadow-xs">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
              Passenger Portal &middot; Live Railway Information
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Hello Rajesh, Welcome back!
            </h1>
            <p className="mt-1 text-sm text-emerald-100">
              Track live arrival updates, platform numbers, and dynamic ETA predictions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/map"
              className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-semibold text-rp-primary transition-colors hover:bg-emerald-50"
            >
              <Navigation className="h-4 w-4" />
              Track Live Train
            </Link>
            <Link
              to="/search"
              className="inline-flex items-center gap-2 rounded-md border border-emerald-300/40 bg-rp-primary-dark/60 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rp-primary-dark"
            >
              <Clock className="h-4 w-4" />
              Search Trains
            </Link>
          </div>
        </div>
      </section>

      {/* Dual-Mode Search Card */}
      <section className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-3 border-b border-rp-border pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-rp-text">
              <Search className="h-4 w-4 text-rp-primary" />
              Where would you like to go today?
            </h2>
            <p className="mt-0.5 text-xs text-rp-muted">
              Search live schedules, real-time availability, and accurate arrival estimates.
            </p>
          </div>

          <div className="inline-flex rounded-md border border-rp-border bg-rp-bg p-1">
            <button
              type="button"
              onClick={() => setSearchMode('route')}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                searchMode === 'route'
                  ? 'bg-rp-card text-rp-primary shadow-xs'
                  : 'text-rp-muted hover:text-rp-text'
              }`}
            >
              By Station Route
            </button>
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
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="mt-4">
          {searchMode === 'route' ? (
            <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-12">
              <div className="md:col-span-4">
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

              <div className="md:col-span-4">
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

              <div className="md:col-span-3 flex gap-2">
                <div className="flex-1">
                  <label className="mb-1 block text-xs font-medium text-rp-muted">
                    Date
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-rp-muted" />
                    <input
                      type="date"
                      value={journeyDate}
                      onChange={(e) => setJourneyDate(e.target.value)}
                      className="w-full rounded-md border border-rp-border bg-rp-bg/50 py-2 pl-8 pr-2 text-xs text-rp-text focus:border-rp-primary focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="self-end rounded-md bg-rp-primary px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rp-primary-dark"
                >
                  Search
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <TrainFront className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-rp-muted" />
                <input
                  type="text"
                  value={trainQuery}
                  onChange={(e) => setTrainQuery(e.target.value)}
                  placeholder="Enter Train Number (e.g. 12952) or Name..."
                  className="w-full rounded-md border border-rp-border bg-rp-bg/50 py-2 pl-9 pr-3 text-sm text-rp-text focus:border-rp-primary focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-md bg-rp-primary px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-rp-primary-dark"
              >
                Check Live ETA
              </button>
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
        <LoadingSpinner label="Loading your pinned journey..." />
      ) : (
        <>
          {/* Pinned Active Journey */}
          {pinnedTrain && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-rp-text">
                    Your Pinned Active Journey
                  </h2>
                  <p className="text-xs text-rp-muted">
                    Live journey updates for your currently tracked ticket
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-rp-primary">
                  <span className="h-1.5 w-1.5 rounded-full bg-rp-primary" />
                  Live on Track
                </span>
              </div>

              <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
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
                        label={`On Time (+${pinnedTrain.delayMinutes} mins)`}
                      />
                    </div>
                    <p className="mt-1 text-xs text-rp-muted">
                      {pinnedTrain.origin.name} ({pinnedTrain.origin.code}) &rarr;{' '}
                      {pinnedTrain.destination.name} ({pinnedTrain.destination.code}) &middot;
                      Coach B4, Seat 24
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      to="/map"
                      className="inline-flex items-center gap-1.5 rounded-md bg-rp-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-rp-primary-dark"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      Live Map Tracking
                    </Link>
                    <Link
                      to={`/trains/${pinnedTrain.trainNumber}`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-rp-border bg-rp-bg px-3.5 py-2 text-xs font-semibold text-rp-text hover:border-rp-primary hover:text-rp-primary"
                    >
                      Full Schedule & Coach Map
                    </Link>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  <div className="rounded-lg border border-rp-border bg-rp-bg/50 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
                      Next Station
                    </p>
                    <p className="mt-1 text-base font-semibold text-rp-text">
                      {pinnedTrain.nextStation} (Platform {pinnedTrain.nextStationPlatform})
                    </p>
                    <p className="mt-1 text-xs font-medium text-rp-primary">
                      Arriving in approx {pinnedTrain.nextStationEtaMins} mins
                    </p>
                  </div>

                  <div className="rounded-lg border border-rp-border bg-rp-bg/50 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
                      Expected Arrival ({pinnedTrain.destination.code})
                    </p>
                    <p className="mt-1 text-base font-semibold text-rp-text tabular-nums">
                      {pinnedTrain.predictedEta}
                    </p>
                    <p className="mt-1 text-xs text-rp-muted">
                      Scheduled: {pinnedTrain.scheduledArrival} &middot;{' '}
                      <span className="font-medium text-rp-primary">
                        {pinnedTrain.confidence}% On-Time Record
                      </span>
                    </p>
                  </div>

                  <div className="rounded-lg border border-rp-border bg-rp-bg/50 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
                      Speed & Comfort
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-base font-semibold text-rp-text tabular-nums">
                      <Gauge className="h-4 w-4 text-rp-secondary" />
                      {pinnedTrain.speedKmph} km/h
                    </p>
                    <p className="mt-1 text-xs text-rp-muted">
                      Last Crossed: {pinnedTrain.lastStationCrossed}
                    </p>
                  </div>
                </div>

                {/* Live Journey Progress */}
                <div className="mt-5 border-t border-rp-border pt-4">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-semibold uppercase tracking-wider text-rp-muted">
                      Live Journey Progress
                    </span>
                    <span className="font-medium text-rp-primary tabular-nums">
                      {Math.round(
                        (pinnedTrain.distanceCoveredKm / pinnedTrain.totalDistanceKm) * 100
                      )}
                      % Distance Completed ({pinnedTrain.distanceCoveredKm} of{' '}
                      {pinnedTrain.totalDistanceKm} km)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {pinnedTrain.stops
                      ?.filter((s) => s.isMajor)
                      .map((stop) => (
                        <div
                          key={stop.code}
                          className={`rounded-md border p-2.5 text-xs ${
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
                              className={`h-2 w-2 rounded-full ${
                                stop.state === 'current'
                                  ? 'bg-rp-primary'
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

          {/* My Followed Trains */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-rp-text">
                  My Followed Trains
                </h2>
                <p className="text-xs text-rp-muted">
                  Quick status check for family members and saved trips
                </p>
              </div>
              <Link
                to="/search"
                className="text-xs font-semibold text-rp-primary hover:underline"
              >
                View all trains &rarr;
              </Link>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {followedTrains.map((train) => (
                <div
                  key={train.id}
                  className="flex flex-col justify-between rounded-lg border border-rp-border bg-rp-card p-4 shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-rp-bg px-2 py-0.5 text-xs font-semibold text-rp-primary">
                        {train.trainNumber}
                      </span>
                      <StatusBadge status={train.status} />
                    </div>
                    <h3 className="mt-2 text-sm font-semibold text-rp-text">
                      {train.name}
                    </h3>
                    <p className="text-xs text-rp-muted">
                      {train.origin.name} ({train.origin.code}) &rarr;{' '}
                      {train.destination.name} ({train.destination.code})
                    </p>
                  </div>

                  <div className="mt-4 space-y-1 border-t border-rp-border pt-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-rp-muted">Next Station:</span>
                      <span className="font-medium text-rp-text">{train.nextStation}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-rp-muted">Predicted ETA:</span>
                      <span className="font-semibold text-rp-text tabular-nums">
                        {train.predictedEta}
                      </span>
                    </div>
                    <div className="pt-2 text-right">
                      <Link
                        to={`/trains/${train.trainNumber}`}
                        className="inline-flex items-center gap-0.5 font-semibold text-rp-primary hover:underline"
                      >
                        Track <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Bottom Advisory Cards */}
          <section className="grid gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-rp-border bg-rp-card p-4 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-semibold text-rp-text">
                <Sun className="h-4 w-4 text-rp-warning" />
                Route Weather & Fog Advisory
              </div>
              <p className="mt-2 text-xs leading-relaxed text-rp-muted">
                Clear skies along the Western Corridor. No dense fog or speed
                restrictions between Vadodara, Surat, and Mumbai.
              </p>
            </div>

            <div className="rounded-lg border border-rp-border bg-rp-card p-4 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-semibold text-rp-text">
                <Building2 className="h-4 w-4 text-rp-primary" />
                Platform & Station Amenities
              </div>
              <p className="mt-2 text-xs leading-relaxed text-rp-muted">
                Surat Jn Platform 1 features wheelchair assistance, IRCTC food
                courts, and elevator access to the main concourse.
              </p>
            </div>

            <div className="rounded-lg border border-rp-border bg-rp-card p-4 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-semibold text-rp-text">
                <PhoneCall className="h-4 w-4 text-rp-danger" />
                Emergency & Assistance (24&times;7)
              </div>
              <div className="mt-2 flex items-center justify-between rounded-md bg-red-50 px-3 py-2 text-xs">
                <span className="font-medium text-red-900">
                  Railway Helpline & Security
                </span>
                <span className="rounded bg-rp-danger px-2 py-0.5 font-bold text-white">
                  139
                </span>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
