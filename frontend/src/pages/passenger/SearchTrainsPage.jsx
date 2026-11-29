import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Navigation, TrainFront } from 'lucide-react';
import {
  PageHeader,
  SearchBar,
  StatusBadge,
  LoadingSpinner,
  EmptyState,
  ErrorMessage,
} from '../../components';
import { railService } from '../../services/railService';

const TRAIN_TYPES = [
  'All Trains',
  'Rajdhani & Tejas',
  'Vande Bharat',
  'Shatabdi & Superfast',
];

export default function SearchTrainsPage() {
  const [searchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQ);
  const [selectedType, setSelectedType] = useState('All Trains');
  const [trains, setTrains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchTrains = async (q = query) => {
    setLoading(true);
    setError('');
    try {
      const data = await railService.getTrains(q);
      setTrains(data);
    } catch (err) {
      setError(err.message || 'Unable to search trains.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrains(initialQ);
  }, [initialQ]);

  const filteredTrains = trains.filter((t) =>
    selectedType === 'All Trains' ? true : t.type === selectedType
  );

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Passenger Services > Search Trains & Smart ETA"
        title="Find Trains & Live Arrival Predictions"
        subtitle="Accurate arrival times powered by real-time corridor tracking."
      />

      {/* Search & Filter Bar */}
      <div className="space-y-4 rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchBar
            value={query}
            onChange={(val) => {
              setQuery(val);
              fetchTrains(val);
            }}
            placeholder="Search by train number (e.g. 12952), train name, or station code..."
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-rp-muted">
            Train Type:
          </span>
          {TRAIN_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setSelectedType(type)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                selectedType === type
                  ? 'bg-rp-primary text-white'
                  : 'border border-rp-border bg-rp-bg text-rp-text hover:border-rp-primary'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={() => fetchTrains(query)} />}

      {loading ? (
        <LoadingSpinner label="Searching railway corridors..." />
      ) : filteredTrains.length === 0 ? (
        <EmptyState
          title="No matching trains found"
          description="Try clearing your search text or selecting 'All Trains'."
        />
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-medium text-rp-muted">
            Showing <strong className="text-rp-text">{filteredTrains.length} trains</strong>{' '}
            sorted by predicted arrival
          </p>

          {filteredTrains.map((train) => (
            <div
              key={train.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs transition-shadow hover:shadow-sm lg:flex-row lg:items-center"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-16 shrink-0 flex-col items-center justify-center rounded-lg bg-rp-primary text-white">
                  <span className="text-[10px] uppercase opacity-80">Train</span>
                  <span className="text-sm font-bold tabular-nums">
                    {train.trainNumber}
                  </span>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-rp-text">
                      {train.name}
                    </h2>
                    <span className="rounded bg-rp-bg px-2 py-0.5 text-[11px] font-medium text-rp-secondary">
                      {train.type}
                    </span>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-rp-muted">
                    <TrainFront className="h-3.5 w-3.5 text-rp-primary" />
                    Current Status: <strong className="text-rp-text">{train.currentStation}</strong>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 text-sm">
                <div>
                  <p className="text-[11px] uppercase text-rp-muted">Departs</p>
                  <p className="font-semibold text-rp-text tabular-nums">
                    {train.departureTime}
                  </p>
                  <p className="text-xs text-rp-muted">
                    {train.origin.name} ({train.origin.code})
                  </p>
                </div>

                <div className="flex flex-col items-center text-xs text-rp-muted">
                  <span>{train.duration}</span>
                  <ArrowRight className="my-0.5 h-4 w-4 text-rp-secondary" />
                </div>

                <div>
                  <p className="text-[11px] uppercase text-rp-muted">Scheduled</p>
                  <p className="font-semibold text-rp-text tabular-nums">
                    {train.scheduledArrival}
                  </p>
                  <p className="text-xs text-rp-muted">
                    {train.destination.name} ({train.destination.code})
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-start gap-2 border-t border-rp-border pt-3 lg:items-end lg:border-t-0 lg:pt-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
                  Smart Estimated Arrival
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-rp-text tabular-nums">
                    {train.predictedEta}
                  </span>
                  <StatusBadge status={train.status} />
                </div>
                {train.etaRange && (
                  <p className="text-[11px] text-rp-muted tabular-nums">
                    Range: <strong className="text-rp-text">{train.etaRange}</strong> &middot;{' '}
                    {train.remainingMinutes} min remaining
                  </p>
                )}
                <div className="flex items-center gap-2">
                  <Link
                    to={`/trains/${train.trainNumber}`}
                    className="rounded-md border border-rp-border bg-rp-bg px-3 py-1.5 text-xs font-semibold text-rp-text hover:border-rp-primary hover:text-rp-primary"
                  >
                    Train Details
                  </Link>
                  <Link
                    to="/map"
                    className="inline-flex items-center gap-1 rounded-md bg-rp-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-rp-primary-dark"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Track Live
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
