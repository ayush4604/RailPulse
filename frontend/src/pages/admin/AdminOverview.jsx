import { useEffect, useState } from 'react';
import { TrainFront, Gauge, Clock, AlertTriangle } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import {
  PageHeader,
  StatCard,
  DataTable,
  StatusBadge,
  LoadingSpinner,
  ErrorMessage,
  StaggerContainer,
  StaggerItem,
  ScrollReveal,
} from '../../components';
import { railService } from '../../services/railService';

export default function AdminOverview() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await railService.getAdminOverview();
      setOverview(data);
    } catch (err) {
      setError(err.message || 'Unable to load admin operations overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  if (loading) {
    return <LoadingSpinner label="Loading operations overview..." />;
  }

  if (error) {
    return <ErrorMessage message={error} onRetry={loadOverview} />;
  }

  const logColumns = [
    { key: 'timestamp', label: 'Time' },
    {
      key: 'service',
      label: 'Service',
      render: (row) => (
        <span className="font-medium text-rp-primary">{row.service}</span>
      ),
    },
    { key: 'event', label: 'Event Description' },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Admin Portal"
        title="Railway Operations Overview"
        subtitle="System-wide ETA prediction accuracy, corridor punctuality, and pipeline health."
      />

      <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StaggerItem>
          <StatCard
            title="Active Fleet"
            value={overview.stats.activeTrains}
            subtitle="Live telemetry streams"
            icon={TrainFront}
            trend="100% Sync"
            trendType="positive"
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            title="On-Time Performance"
            value={`${overview.stats.onTimePercentage}%`}
            subtitle="National corridor avg"
            icon={Gauge}
            trend="+1.8%"
            trendType="positive"
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            title="Mean ETA Error"
            value={`${overview.stats.avgPredictionErrorMin} min`}
            subtitle="Rolling 6-hour MAE"
            icon={Clock}
            trend="Within SLA"
            trendType="positive"
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            title="Active Corridor Alerts"
            value={overview.stats.activeAlerts}
            subtitle="Requires operator review"
            icon={AlertTriangle}
            trend="Attention"
            trendType="warning"
          />
        </StaggerItem>
      </StaggerContainer>

      <ScrollReveal className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-rp-border bg-rp-card p-5 shadow-xs">
          <h2 className="text-sm font-semibold text-rp-text">
            ETA Prediction Accuracy Trend (%)
          </h2>
          <p className="mt-0.5 text-xs text-rp-muted">
            Hourly model accuracy across active express corridors
          </p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={overview.accuracyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E3" />
                <XAxis dataKey="hour" tick={{ fontSize: 12, fill: '#546E7A' }} />
                <YAxis domain={[80, 100]} tick={{ fontSize: 12, fill: '#546E7A' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="accuracy"
                  stroke="#145A43"
                  fill="#287D70"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-rp-border bg-rp-card p-5 shadow-xs">
          <h2 className="text-sm font-semibold text-rp-text">
            Delay Causes Breakdown
          </h2>
          <p className="mt-0.5 text-xs text-rp-muted">
            Active delay incidents grouped by primary operational factor
          </p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview.delayCauses}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E3" />
                <XAxis dataKey="cause" tick={{ fontSize: 11, fill: '#546E7A' }} />
                <YAxis tick={{ fontSize: 12, fill: '#546E7A' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#287D70" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </ScrollReveal>

      <ScrollReveal>
        <h2 className="mb-3 text-sm font-semibold text-rp-text">
          Recent System Events
        </h2>
        <DataTable columns={logColumns} data={overview.logs} />
      </ScrollReveal>
    </div>
  );
}
