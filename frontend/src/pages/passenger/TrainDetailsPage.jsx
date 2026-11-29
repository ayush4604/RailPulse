import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Navigation,
  Sun,
  GitBranch,
  History,
  CheckCircle2,
  TrainFront,
  Utensils,
  PhoneCall,
} from 'lucide-react';
import {
  StatusBadge,
  LoadingSpinner,
  ErrorMessage,
} from '../../components';
import CoachSeatMapModal from '../../components/CoachSeatMapModal';
import { railService } from '../../services/railService';

export default function TrainDetailsPage() {
  const { trainNumber = '12952' } = useParams();
  const [train, setTrain] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAllStops, setShowAllStops] = useState(false);
  const [selectedCoach, setSelectedCoach] = useState(null);

  const loadTrain = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await railService.getTrainByNumber(trainNumber);
      setTrain(data);
    } catch (err) {
      setError(err.message || 'Unable to load train details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrain();
  }, [trainNumber]);

  if (loading) return <LoadingSpinner label="Loading train timetable and rake details..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadTrain} />;
  if (!train) return null;

  const stops = train.stops || [];
  const visibleStops = showAllStops ? stops : stops.filter((s) => s.isMajor);
  const coaches = train.coaches || [];

  return (
    <div className="space-y-6 animate-rp-fade-up">
      {/* Dark Forest Green Hero */}
      <section className="rounded-xl bg-rp-primary p-6 text-white shadow-xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded bg-rp-primary-dark px-2 py-0.5 font-bold">
                {train.trainNumber}
              </span>
              <span className="text-emerald-100">{train.type}</span>
              <span className="text-emerald-200">&bull; Runs Daily</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              {train.name}
            </h1>
            <p className="mt-1 text-sm text-emerald-100">
              {train.origin.name} ({train.origin.code}) &rarr; {train.destination.name} (
              {train.destination.code}) &middot; {train.totalDistanceKm.toLocaleString()} km
              total distance
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/map"
              className="inline-flex items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-xs font-semibold text-rp-primary hover:bg-emerald-50"
            >
              <Navigation className="h-3.5 w-3.5" />
              Live GPS Map
            </Link>
            <Link
              to="/search"
              className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300/40 bg-rp-primary-dark/60 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rp-primary-dark"
            >
              Change Train
            </Link>
          </div>
        </div>
      </section>

      {/* 4 Summary KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-rp-border bg-rp-card p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
            Next Station Halt
          </p>
          <p className="mt-1 text-base font-semibold text-rp-text">
            {train.nextStation} (PF {train.nextStationPlatform})
          </p>
          <p className="mt-1 text-xs text-rp-primary">
            Arriving in approx {train.nextStationEtaMins} mins &middot; ETA{' '}
            {train.nextStationEta}
          </p>
        </div>

        <div className="rounded-lg border border-rp-border bg-rp-card p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
            Final Destination (ML ETA)
          </p>
          <p className="mt-1 text-base font-semibold text-rp-text tabular-nums">
            {train.predictedEta} Expected
          </p>
          <p className="mt-1 text-xs text-rp-muted tabular-nums">
            Range: <strong className="text-rp-text">{train.etaRange}</strong>
          </p>
          <p className="mt-0.5 text-[11px] text-rp-muted tabular-nums">
            Sched: {train.scheduledArrival} &middot; Baseline: {train.baselineEta} &middot;{' '}
            <span className="font-medium text-rp-primary">
              {train.remainingMinutes}m remaining
            </span>
          </p>
        </div>

        <div className="rounded-lg border border-rp-border bg-rp-card p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
            Current Speed & Motion
          </p>
          <p className="mt-1 text-base font-semibold text-rp-text tabular-nums">
            {train.speedKmph} km/h
          </p>
          <p className="mt-1 text-xs text-rp-muted">
            Last Station: {train.lastStationCrossed}
          </p>
        </div>

        <div className="rounded-lg border border-rp-border bg-rp-card p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
            Your Coach & Seat
          </p>
          <p className="mt-1 text-base font-semibold text-rp-text">
            Coach B4, Seat 24
          </p>
          <button
            type="button"
            onClick={() =>
              setSelectedCoach(
                coaches.find((c) => c.id === 'B4') || {
                  id: 'B4',
                  classType: '3A AC',
                  note: '4 Vacant Berths (Bay 1 & Bay 5)',
                }
              )
            }
            className="mt-1 text-xs font-semibold text-rp-primary hover:underline"
          >
            View Seat Layout &rarr;
          </button>
        </div>
      </section>

      {/* Why this estimated arrival time? */}
      {train.etaExplanation && (
        <section className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-rp-text">
                Why might this train be early or late?
              </h2>
              <p className="text-xs text-rp-muted">
                Simple check of weather, track traffic, and past train speed.
              </p>
            </div>
            <StatusBadge status={train.status} label="Easy Explanation" />
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-rp-border bg-rp-bg/50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-rp-text">
                <Sun className="h-4 w-4 text-rp-warning" />
                {train.etaExplanation.weather.title}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-rp-muted">
                {train.etaExplanation.weather.summary}
              </p>
              <p className="mt-2 text-xs font-medium text-rp-primary">
                {train.etaExplanation.weather.badge}
              </p>
            </div>

            <div className="rounded-lg border border-rp-border bg-rp-bg/50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-rp-text">
                <GitBranch className="h-4 w-4 text-rp-secondary" />
                {train.etaExplanation.congestion.title}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-rp-muted">
                {train.etaExplanation.congestion.summary}
              </p>
              <p className="mt-2 text-xs font-medium text-rp-secondary">
                {train.etaExplanation.congestion.badge}
              </p>
            </div>

            <div className="rounded-lg border border-rp-border bg-rp-bg/50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-rp-text">
                <History className="h-4 w-4 text-rp-primary" />
                {train.etaExplanation.recovery.title}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-rp-muted">
                {train.etaExplanation.recovery.summary}
              </p>
              <p className="mt-2 text-xs font-medium text-rp-primary">
                {train.etaExplanation.recovery.badge}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Journey Route & Timetable */}
      {stops.length > 0 && (
        <section className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rp-border pb-4">
            <div>
              <h2 className="text-base font-semibold text-rp-text">
                Journey Route & Timetable
              </h2>
              <p className="text-xs text-rp-muted">
                Live station progress with confirmed platform numbers and timings
              </p>
            </div>

            <div className="inline-flex rounded-md border border-rp-border bg-rp-bg p-1 text-xs">
              <button
                type="button"
                onClick={() => setShowAllStops(false)}
                className={`rounded px-3 py-1 font-medium ${
                  !showAllStops
                    ? 'bg-rp-card text-rp-primary shadow-xs'
                    : 'text-rp-muted hover:text-rp-text'
                }`}
              >
                Major Halts Only
              </button>
              <button
                type="button"
                onClick={() => setShowAllStops(true)}
                className={`rounded px-3 py-1 font-medium ${
                  showAllStops
                    ? 'bg-rp-card text-rp-primary shadow-xs'
                    : 'text-rp-muted hover:text-rp-text'
                }`}
              >
                Show All {stops.length} Stops
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {visibleStops.map((stop) => (
              <div
                key={stop.code}
                className={`flex flex-col justify-between gap-3 rounded-lg border p-3.5 sm:flex-row sm:items-center ${
                  stop.state === 'current'
                    ? 'border-rp-primary bg-emerald-50/60'
                    : 'border-rp-border bg-rp-card'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    {stop.state === 'passed' ? (
                      <CheckCircle2 className="h-5 w-5 text-rp-primary" />
                    ) : stop.state === 'current' ? (
                      <TrainFront className="h-5 w-5 text-rp-primary" />
                    ) : (
                      <span className="mt-1 block h-3 w-3 rounded-full border-2 border-rp-muted" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-rp-text">
                        {stop.name} ({stop.code})
                      </span>
                      <span className="rounded border border-rp-border bg-rp-bg px-1.5 py-0.5 text-[11px] font-medium text-rp-text">
                        PF {stop.platform}
                      </span>
                      <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-rp-primary">
                        {stop.statusText}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-rp-muted">
                      {stop.distanceKm} km from origin &middot; Halt {stop.haltMins} mins
                    </p>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-sm font-semibold text-rp-text tabular-nums">
                    {stop.actualOrEta}
                  </p>
                  <p className="text-xs text-rp-muted tabular-nums">
                    Sched: {stop.scheduled}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Coach Composition & Position + Sidebar Info */}
      {coaches.length > 0 && (
        <section className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-rp-text">
                  Coach Composition & Position
                </h2>
                <p className="text-xs text-rp-muted">
                  Click any coach to inspect its seat layout & vacant berths
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <div className="rounded-md bg-rp-text px-3 py-2 text-xs font-semibold text-white">
                Engine
              </div>
              <div className="rounded-md border border-rp-border bg-rp-bg px-3 py-2 text-xs font-semibold text-rp-muted">
                PWR P1
              </div>
              {coaches.map((coach) => (
                <button
                  key={coach.id}
                  type="button"
                  onClick={() => setSelectedCoach(coach)}
                  className={`rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                    coach.isUserCoach
                      ? 'border-rp-primary bg-rp-primary text-white'
                      : 'border-rp-border bg-rp-bg text-rp-text hover:border-rp-primary'
                  }`}
                >
                  <p className="font-bold">
                    {coach.id} ({coach.classType})
                  </p>
                  <p className="text-[10px] opacity-85">
                    {coach.vacant > 0 ? `${coach.vacant} Free` : 'Full'}
                  </p>
                </button>
              ))}
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {coaches.map((coach) => (
                <button
                  key={coach.id}
                  type="button"
                  onClick={() => setSelectedCoach(coach)}
                  className="rounded-lg border border-rp-border bg-rp-bg/40 p-3 text-left transition-colors hover:border-rp-primary"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-rp-text">
                      Coach {coach.id} ({coach.classType})
                    </span>
                    <span className="font-semibold text-rp-primary">
                      {coach.occupancy}% Full
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-rp-muted">{coach.note}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-semibold text-rp-text">
                <Utensils className="h-4 w-4 text-rp-warning" />
                Onboard Catering & Amenities
              </div>
              <p className="mt-2 text-xs leading-relaxed text-rp-muted">
                Morning Breakfast & Tea starts at 06:45 AM after Surat departure.
                E-Catering delivery also available at Borivali station.
              </p>
            </div>

            <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-semibold text-rp-text">
                <PhoneCall className="h-4 w-4 text-rp-danger" />
                Emergency & Assistance
              </div>
              <div className="mt-3 flex items-center justify-between rounded-md bg-red-50 px-3 py-2 text-xs">
                <span className="font-medium text-red-900">
                  Railway Police & Conductor
                </span>
                <span className="rounded bg-rp-danger px-2 py-0.5 font-bold text-white">
                  139
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      <CoachSeatMapModal
        isOpen={Boolean(selectedCoach)}
        coach={selectedCoach}
        onClose={() => setSelectedCoach(null)}
      />
    </div>
  );
}
