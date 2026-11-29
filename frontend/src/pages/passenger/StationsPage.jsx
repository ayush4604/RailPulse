import { useEffect, useState } from 'react';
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
} from '../../components';
import { railService } from '../../services/railService';

export default function StationsPage() {
  const [stations, setStations] = useState([]);
  const [selectedCode, setSelectedCode] = useState('BRC');
  const [corridorQuery, setCorridorQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStations = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await railService.getStations('');
      setStations(data);
    } catch (err) {
      setError(err.message || 'Unable to fetch station operations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStations();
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
      label: 'PF',
      render: (row) => (
        <span className="rounded border border-rp-border bg-rp-bg px-2 py-0.5 text-xs font-semibold">
          {row.pf}
        </span>
      ),
    },
    { key: 'sched', label: 'Sched Arr' },
    { key: 'staticDelay', label: 'Delay' },
    {
      key: 'predicted',
      label: 'ML Predicted Arr',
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
        breadcrumb="Passenger Portal > Station Information"
        title="Railway Station Live Operations & Departures"
        subtitle="Real-time corridor arrival telemetry, platform occupancy grid, and delay trends."
      />

      {error && <ErrorMessage message={error} onRetry={fetchStations} />}

      {loading ? (
        <LoadingSpinner label="Loading station telemetry..." />
      ) : (
        station && (
          <>
            {/* Station Selector & Overview Card */}
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
                <label
                  htmlFor="station-select"
                  className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted"
                >
                  Select Railway Station
                </label>
                <select
                  id="station-select"
                  value={station.code}
                  onChange={(e) => setSelectedCode(e.target.value)}
                  className="mt-2 w-full rounded-md border border-rp-border bg-rp-bg px-3 py-2 text-sm font-medium text-rp-text focus:border-rp-primary focus:outline-none"
                >
                  {stations.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-rp-muted">Quick Codes:</span>
                  {stations.map((s) => (
                    <button
                      key={s.code}
                      type="button"
                      onClick={() => setSelectedCode(s.code)}
                      className={`rounded px-2 py-0.5 font-semibold ${
                        s.code === station.code
                          ? 'bg-rp-primary text-white'
                          : 'border border-rp-border bg-rp-bg text-rp-text hover:border-rp-primary'
                      }`}
                    >
                      {s.code}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-rp-primary px-2 py-0.5 text-xs font-bold text-white">
                        {station.code}
                      </span>
                      <h2 className="text-lg font-semibold text-rp-text">
                        {station.name}
                      </h2>
                    </div>
                    <p className="mt-1 text-xs text-rp-muted">
                      {station.zone} &middot; Division: {station.division} &middot;{' '}
                      {station.platforms} Platforms &middot; {station.elevation}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-rp-primary">
                    {station.grade}
                  </span>
                </div>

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
                      <p className="text-[10px] uppercase text-rp-muted">Yard Load</p>
                      <p className="text-xs font-semibold text-rp-text">
                        {station.yardLoad}% ({station.congestionLevel})
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-lg border border-rp-border bg-rp-bg/50 p-3">
                    <Clock className="h-4 w-4 text-rp-primary" />
                    <div>
                      <p className="text-[10px] uppercase text-rp-muted">Avg Dwell</p>
                      <p className="text-xs font-semibold text-rp-text">
                        {station.avgDwellMins} mins
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Telemetry Table + Platform Grid & Delay Trends */}
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="space-y-3 lg:col-span-2">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-sm font-semibold text-rp-text">
                      Corridor Arrival Telemetry
                    </h3>
                    <p className="text-xs text-rp-muted">
                      Real-time GPS tracking synced with RailPulse ETA predictions
                    </p>
                  </div>
                  <input
                    type="text"
                    value={corridorQuery}
                    onChange={(e) => setCorridorQuery(e.target.value)}
                    placeholder="Filter by destination or train (e.g. MMCT)..."
                    className="w-full rounded-md border border-rp-border bg-rp-card px-3 py-1.5 text-xs text-rp-text focus:border-rp-primary focus:outline-none sm:w-64"
                  />
                </div>
                <DataTable
                  columns={arrivalColumns}
                  data={filteredArrivals}
                  keyField="trainNo"
                />
              </div>

              <div className="space-y-6">
                <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
                  <h3 className="text-sm font-semibold text-rp-text">
                    Platform Occupancy Grid ({station.platforms} PFs)
                  </h3>
                  <div className="mt-3 space-y-2.5">
                    {(station.platformGrid || []).map((item) => (
                      <div
                        key={item.pf}
                        className="flex items-center justify-between gap-2 rounded-lg border border-rp-border bg-rp-bg/50 px-3 py-2"
                      >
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
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
                  <h3 className="text-sm font-semibold text-rp-text">
                    Station Delay Trends (24-Hr)
                  </h3>
                  <p className="mt-0.5 text-xs text-rp-muted">
                    Average delay (minutes) by time slot
                  </p>
                  <div className="mt-3 h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={station.delayTrends || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E3" />
                        <XAxis
                          dataKey="slot"
                          tick={{ fontSize: 10, fill: '#546E7A' }}
                        />
                        <YAxis tick={{ fontSize: 10, fill: '#546E7A' }} />
                        <Tooltip />
                        <Bar dataKey="delay" fill="#145A43" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}
