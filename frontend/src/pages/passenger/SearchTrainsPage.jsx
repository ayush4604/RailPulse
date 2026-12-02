import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Navigation, TrainFront, Calendar, Gauge, Clock } from 'lucide-react';
import {
  PageHeader,
  SearchBar,
  StatusBadge,
  LoadingSpinner,
  EmptyState,
  ErrorMessage,
  SegmentedPillGroup,
  StaggerContainer,
  StaggerItem,
} from '../../components';
import { RP_SPRING_GENTLE } from '../../components/motion/MotionPrimitives';
import { railService } from '../../services/railService';
import { getSavedUserCity, trainMatchesCity } from '../../utils/locationHelper';

const TRAIN_TYPES = [
  'All Trains',
  'Rajdhani & Tejas',
  'Vande Bharat',
  'Shatabdi & Superfast',
];

function extractStationToken(raw) {
  const match = raw.match(/\(([^)]+)\)/);
  return (match ? match[1] : raw).trim();
}

export default function SearchTrainsPage() {
  const [searchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const initialFrom = searchParams.get('from') || '';
  const initialTo = searchParams.get('to') || '';
  const initialDate =
    searchParams.get('date') || new Date().toISOString().split('T')[0];

  const [query, setQuery] = useState(
    initialQ || (initialFrom ? extractStationToken(initialFrom) : '')
  );
  const [journeyDate, setJourneyDate] = useState(initialDate);
  const [selectedType, setSelectedType] = useState('All Trains');
  const [trains, setTrains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchTrains = async (q = query) => {
    setLoading(true);
    setError('');
    try {
      const data = await railService.getTrains(q);
      if (initialTo && !initialQ && q === extractStationToken(initialFrom)) {
        const toToken = extractStationToken(initialTo).toLowerCase();
        const routeMatches = data.filter(
          (t) =>
            t.destination.code.toLowerCase().includes(toToken) ||
            t.destination.name.toLowerCase().includes(toToken) ||
            t.stops?.some(
              (s) =>
                s.code.toLowerCase().includes(toToken) ||
                s.name.toLowerCase().includes(toToken)
            )
        );
        setTrains(routeMatches.length > 0 ? routeMatches : data);
      } else {
        setTrains(data);
      }
    } catch (err) {
      setError(err.message || 'Unable to search trains.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const startQ =
      initialQ ||
      (initialFrom ? extractStationToken(initialFrom) : userCity?.code || '');
    const timer = setTimeout(() => {
      fetchTrains(query || startQ);
    }, 220);
    return () => clearTimeout(timer);
  }, [query, initialQ, initialFrom, initialTo]);

  const userCity = getSavedUserCity();

  const filteredTrains = trains
    .filter((t) => (selectedType === 'All Trains' ? true : t.type === selectedType))
    .sort((a, b) => {
      if (!userCity) return 0;
      const aMatch = trainMatchesCity(a, userCity) ? 0 : 1;
      const bMatch = trainMatchesCity(b, userCity) ? 0 : 1;
      return aMatch - bMatch;
    });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Search All Trains"
        title="Find Any Train & When It Will Reach"
        subtitle="Type a train number or station name to see live arrival times."
      />

      {/* Search & Filter Bar */}
      <div className="space-y-4 rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchBar
            value={query}
            onChange={(val) => {
              setQuery(val);
            }}
            onSubmit={(val) => fetchTrains(val)}
            placeholder="Search ANY train by number (e.g. 17020, 12303), name, or station..."
            className="flex-1"
          />
          <div className="relative sm:w-48">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-rp-muted" />
            <input
              type="date"
              aria-label="Journey Date"
              value={journeyDate}
              onChange={(e) => setJourneyDate(e.target.value)}
              className="w-full rounded-md border border-rp-border bg-rp-card py-2 pl-9 pr-3 text-sm text-rp-text focus:border-rp-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-rp-muted">
            Train Type:
          </span>
          <SegmentedPillGroup
            options={TRAIN_TYPES}
            value={selectedType}
            onChange={setSelectedType}
            layoutId="searchTrainTypePill"
            variant="pill"
          />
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

          <StaggerContainer key={`${selectedType}-${query}`} className="space-y-3">
            {filteredTrains.map((train) => (
              <StaggerItem key={train.id}>
                <motion.div
                  whileHover={{ y: -3, boxShadow: '0 8px 20px rgba(38, 50, 56, 0.08)' }}
                  transition={RP_SPRING_GENTLE}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs transition-colors hover:border-rp-secondary lg:flex-row lg:items-center"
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
                        {userCity && trainMatchesCity(train, userCity) && (
                          <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-rp-primary">
                            Near {userCity.name}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-rp-muted">
                        <span className="inline-flex items-center gap-1">
                          <TrainFront className="h-3.5 w-3.5 text-rp-primary" />
                          Current Location:{' '}
                          <strong className="text-rp-text">{train.currentStation}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Gauge className="h-3.5 w-3.5 text-rp-secondary" />
                          Speed: <strong className="text-rp-text">{train.speedKmph} km/h</strong>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-rp-warning" />
                          Delay:{' '}
                          <strong className={train.delayMinutes > 5 ? 'text-rp-danger' : 'text-rp-primary'}>
                            {train.delayMinutes > 0 ? `+${train.delayMinutes} mins late` : 'On Time'}
                          </strong>
                        </span>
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
                      <motion.div
                        animate={{ x: [0, 4, 0] }}
                        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                      >
                        <ArrowRight className="my-0.5 h-4 w-4 text-rp-secondary" />
                      </motion.div>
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
                      <motion.div whileTap={{ scale: 0.95 }}>
                        <Link
                          to={`/trains/${train.trainNumber}`}
                          className="inline-block rounded-md border border-rp-border bg-rp-bg px-3 py-1.5 text-xs font-semibold text-rp-text hover:border-rp-primary hover:text-rp-primary"
                        >
                          Train Details
                        </Link>
                      </motion.div>
                      <motion.div whileTap={{ scale: 0.95 }}>
                        <Link
                          to={`/map?train=${train.trainNumber}`}
                          className="inline-flex items-center gap-1 rounded-md bg-rp-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-rp-primary-dark"
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          Track Live
                        </Link>
                      </motion.div>
                    </div>
                  </div>
                </motion.div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      )}
    </div>
  );
}
