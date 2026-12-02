import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { CloudSun, Activity, Clock } from 'lucide-react';
import {
  PageHeader,
  DataTable,
  StatusBadge,
  LoadingSpinner,
  ErrorMessage,
  SegmentedPillGroup,
  StaggerContainer,
  StaggerItem,
  ScrollReveal,
  AnimatedCounter,
  StationAutocomplete,
} from '../../components';
import { RP_EASE } from '../../components/motion/MotionPrimitives';
import { railService } from '../../services/railService';
import { getSavedUserCity } from '../../utils/locationHelper';

export default function StationsPage() {
  const savedCity = getSavedUserCity();
  const [stations, setStations] = useState([]);
  const [stationSearch, setStationSearch] = useState('');
  const [selectedCode, setSelectedCode] = useState(savedCity?.code || 'BRC');
  const [corridorQuery, setCorridorQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStations = async (q = '') => {
    setLoading(true);
    setError('');
    try {
      const data = await railService.getStations(q);
      setStations(data);
      if (data.length > 0 && !data.some((s) => s.code === selectedCode)) {
        setSelectedCode(data[0].code);
      }
    } catch (err) {
      setError(err.message || 'Unable to fetch station operations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStations('');
  }, []);

  const station =
    stations.find((s) => s.code === selectedCode) || stations[0] || null;

  const filteredArrivals = (station?.arrivals || []).filter((row) => {
    const q = corridorQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      row.trainNo.toLowerCase().includes(q) ||
      row.name.toLowerCase().includes(q) ||
      row.route.toLowerCase().includes(q)
    );
  });

  const stationOptions = stations.map((s) => ({
    value: s.code,
    label: `${s.name} (${s.code})`,
  }));

  const arrivalColumns = [
    {
      key: 'trainNo',
      label: 'Train No & Name',
      render: (row) => (
        <div>
          <span className="font-semibold text-rp-primary">{row.trainNo}</span>
          <p className="text-xs text-rp-muted">{row.name}</p>
        </div>
      ),
    },
    { key: 'route', label: 'Route' },
    {
      key: 'pf',
      label: 'Platform',
      render: (row) => (
        <span className="rounded border border-rp-border bg-rp-bg px-2 py-0.5 text-xs font-semibold">
          {row.pf}
        </span>
      ),
    },
    { key: 'sched', label: 'Scheduled' },
    { key: 'staticDelay', label: 'Late By' },
    {
      key: 'predicted',
      label: 'Expected Arrival',
      render: (row) => (
        <span className="font-semibold text-rp-text tabular-nums">
          {row.predicted}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Station & Platform Board"
        title="Station Arrival & Platform Board"
        subtitle="Pick a station to see which trains are coming and which platform to wait on."
      />

      {error && <ErrorMessage message={error} onRetry={fetchStations} />}

      {loading ? (
        <LoadingSpinner label="Loading station board..." />
      ) : (
        station && (
          <>
            {/* 1. Simple Station Picker & All-India Search (First) */}
            <section className="rounded-xl border border-rp-border bg-rp-card p-4 shadow-xs space-y-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchStations(stationSearch);
                }}
                className="flex flex-col gap-2 sm:flex-row sm:items-center"
              >
                <div className="flex-1">
                  <StationAutocomplete
                    value={stationSearch}
                    onChange={setStationSearch}
                    onSelectSuggestion={(item) => fetchStations(item.code)}
                    placeholder="Search ANY Indian station by name or code (e.g. Indore, Jaipur, Pune, BPL)..."
                    inputClassName="w-full rounded-md border border-rp-border bg-rp-bg py-2 pl-9 pr-3 text-xs text-rp-text focus:border-rp-primary focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="rounded-md bg-rp-primary px-4 py-2 text-xs font-semibold text-white hover:bg-rp-primary-dark"
                  >
                    Find Station
                  </button>
                  {stationSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setStationSearch('');
                        fetchStations('');
                      }}
                      className="rounded-md border border-rp-border bg-rp-bg px-3 py-2 text-xs font-medium text-rp-muted hover:text-rp-text"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </form>

              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-rp-muted">
                    Pick Station:
                  </span>
                  <SegmentedPillGroup
                    options={stationOptions}
                    value={station.code}
                    onChange={setSelectedCode}
                    layoutId="stationsPickerPill"
                    variant="pill"
                  />
                </div>

                <select
                  aria-label="Select Railway Station"
                  value={station.code}
                  onChange={(e) => setSelectedCode(e.target.value)}
                  className="rounded-md border border-rp-border bg-rp-bg px-3 py-1.5 text-xs font-medium text-rp-text focus:border-rp-primary focus:outline-none"
                >
                  {stations.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {/* Keyed station view transition */}
            <motion.div
              key={station.code}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: RP_EASE }}
              className="space-y-6"
            >
              {/* 1.5 At-a-Glance Station Summary (Weather, Active Trains, Delay) */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="flex items-center gap-3 rounded-xl border border-rp-border bg-rp-card px-4 py-3 shadow-xs">
                  <CloudSun className="h-5 w-5 text-rp-warning" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-rp-muted">
                      Live Weather
                    </p>
                    <p className="text-sm font-bold text-rp-text">{station.weather}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-rp-border bg-rp-card px-4 py-3 shadow-xs">
                  <Activity className="h-5 w-5 text-rp-secondary" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-rp-muted">
                      Trains Passing ({station.code})
                    </p>
                    <p className="text-sm font-bold text-rp-text">
                      <AnimatedCounter value={station.activeTrains} /> Trains &middot;{' '}
                      {station.platforms} Platforms
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-rp-border bg-rp-card px-4 py-3 shadow-xs">
                  <Clock className="h-5 w-5 text-rp-primary" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-rp-muted">
                      Average Delay
                    </p>
                    <p className="text-sm font-bold text-rp-text">
                      <AnimatedCounter value={station.avgDelayMinutes} /> mins ({station.congestionLevel} crowd)
                    </p>
                  </div>
                </div>
              </div>

              {/* 2. Arriving Trains & Platform Table */}
              <section className="space-y-3">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-base font-semibold text-rp-text">
                      Trains Coming to {station.name} ({station.code})
                    </h2>
                    <p className="text-xs text-rp-muted">
                      Check platform number and expected arrival time before boarding.
                    </p>
                  </div>
                  <input
                    type="text"
                    value={corridorQuery}
                    onChange={(e) => setCorridorQuery(e.target.value)}
                    placeholder="Filter by destination or train (e.g. MMCT)..."
                    className="w-full rounded-md border border-rp-border bg-rp-card px-3 py-2 text-xs text-rp-text focus:border-rp-primary focus:outline-none sm:w-72"
                  />
                </div>
                <DataTable
                  columns={arrivalColumns}
                  data={filteredArrivals}
                  keyField="trainNo"
                />
              </section>

              {/* 3. Platform Occupancy Grid */}
              <ScrollReveal className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
                <h2 className="text-sm font-semibold text-rp-text">
                  Platform Status ({station.platforms} Platforms at {station.name})
                </h2>
                <p className="mt-0.5 text-xs text-rp-muted">
                  See which platforms are free or currently occupied by a train.
                </p>
                <StaggerContainer className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {(station.platformGrid || []).map((item) => (
                    <StaggerItem key={item.pf}>
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-rp-border bg-rp-bg/50 px-3 py-2.5 transition-colors hover:border-rp-secondary hover:bg-white">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-rp-text">
                            Platform {item.pf}
                          </p>
                          <p className="truncate text-[11px] text-rp-muted">
                            {item.detail}
                          </p>
                        </div>
                        <StatusBadge status={item.badge} label={item.status} />
                      </div>
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              </ScrollReveal>

              {/* 4. Secondary Info: Station Weather & Delay Chart */}
              <ScrollReveal className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
                  <h2 className="text-sm font-semibold text-rp-text">
                    Station Weather & Crowd Info
                  </h2>
                  <p className="mt-0.5 text-xs text-rp-muted">
                    {station.zone} &middot; {station.division} Division
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="flex items-center gap-2.5 rounded-lg border border-rp-border bg-rp-bg/50 p-3">
                      <CloudSun className="h-4 w-4 text-rp-warning" />
                      <div>
                        <p className="text-[10px] uppercase text-rp-muted">Weather</p>
                        <p className="text-xs font-semibold text-rp-text">
                          {station.weather}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 rounded-lg border border-rp-border bg-rp-bg/50 p-3">
                      <Activity className="h-4 w-4 text-rp-secondary" />
                      <div>
                        <p className="text-[10px] uppercase text-rp-muted">Station Load</p>
                        <p className="text-xs font-semibold text-rp-text">
                          <AnimatedCounter value={`${station.yardLoad}%`} /> ({station.congestionLevel})
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 rounded-lg border border-rp-border bg-rp-bg/50 p-3">
                      <Clock className="h-4 w-4 text-rp-primary" />
                      <div>
                        <p className="text-[10px] uppercase text-rp-muted">Avg Stop Time</p>
                        <p className="text-xs font-semibold text-rp-text">
                          <AnimatedCounter value={station.avgDwellMins} /> mins
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
                  <h2 className="text-sm font-semibold text-rp-text">
                    Usual Delay by Time of Day
                  </h2>
                  <p className="mt-0.5 text-xs text-rp-muted">
                    Average late minutes across 24 hours at {station.code}
                  </p>
                  <div className="mt-3 h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={station.delayTrends || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E3" />
                        <XAxis dataKey="slot" tick={{ fontSize: 10, fill: '#546E7A' }} />
                        <YAxis tick={{ fontSize: 10, fill: '#546E7A' }} />
                        <Tooltip />
                        <Bar dataKey="delay" fill="#145A43" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </ScrollReveal>
            </motion.div>
          </>
        )
      )}
    </div>
  );
}
