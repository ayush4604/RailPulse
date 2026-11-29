import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  PageHeader,
  DataTable,
  StatusBadge,
  LoadingSpinner,
  ErrorMessage,
} from '../../components';
import { railService } from '../../services/railService';

export default function AdminAnalytics() {
  const [overview, setOverview] = useState(null);
  const [breakdownTab, setBreakdownTab] = useState('season');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await railService.getAdminOverview();
      setOverview(data);
    } catch (err) {
      setError(err.message || 'Unable to load delay analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const modelColumns = [
    {
      key: 'model',
      label: 'Candidate Model',
      render: (row) => (
        <div>
          <p className="font-semibold text-rp-text">{row.model}</p>
          <p className="text-xs text-rp-muted">{row.role}</p>
        </div>
      ),
    },
    {
      key: 'mae',
      label: 'MAE (min)',
      render: (row) => (
        <span className="font-semibold text-rp-primary tabular-nums">{row.mae}</span>
      ),
    },
    {
      key: 'rmse',
      label: 'RMSE (min)',
      render: (row) => <span className="tabular-nums">{row.rmse}</span>,
    },
    {
      key: 'r2',
      label: 'R²',
      render: (row) => <span className="tabular-nums">{row.r2}</span>,
    },
    { key: 'within5Min', label: '±5 min' },
    { key: 'within10Min', label: '±10 min' },
    { key: 'within15Min', label: '±15 min' },
    {
      key: 'status',
      label: 'Evaluation Tier',
      render: (row) => <StatusBadge status={row.status} label={row.role} />,
    },
  ];

  const breakdownColumns = [
    {
      key: 'group',
      label: breakdownTab === 'season' ? 'Season / Weather' : 'Train Category',
      render: (row) => <span className="font-semibold text-rp-text">{row.group}</span>,
    },
    {
      key: 'baselineMae',
      label: 'Baseline MAE',
      render: (row) => <span className="text-rp-danger tabular-nums">{row.baselineMae} min</span>,
    },
    {
      key: 'mlMae',
      label: 'ML MAE',
      render: (row) => <span className="font-semibold text-rp-primary tabular-nums">{row.mlMae} min</span>,
    },
    {
      key: 'rmse',
      label: 'RMSE',
      render: (row) => <span className="tabular-nums">{row.rmse} min</span>,
    },
    { key: 'within10Min', label: '±10 min Tolerance' },
  ];

  const breakdownData =
    breakdownTab === 'season'
      ? overview?.seasonBreakdown || []
      : overview?.trainTypeBreakdown || [];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Admin Portal > Delay & Model Analytics"
        title="Model Evaluation & Corridor Delay Analytics"
        subtitle="Candidate regression comparison (MAE, RMSE, R², tolerance windows) and feature importance drivers."
      />

      {error && <ErrorMessage message={error} onRetry={loadAnalytics} />}

      {loading ? (
        <LoadingSpinner label="Loading analytics and evaluation benchmarks..." />
      ) : (
        overview && (
          <>
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
              <strong>Prototype Evaluation Notice:</strong> Metrics below are illustrative
              prototype benchmarks for comparing Baseline, Linear Regression, Random
              Forest, and Gradient Boosting on held-out journeys.
            </div>

            {/* Model Comparison Table */}
            <div className="space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-rp-text">
                  Candidate Regression Model Comparison
                </h2>
                <p className="text-xs text-rp-muted">
                  Target variable: <code className="font-mono">Actual_Time_Remaining_Minutes</code>{' '}
                  (grouped by journey to prevent data leakage)
                </p>
              </div>
              <DataTable
                columns={modelColumns}
                data={overview.modelComparison || []}
              />
            </div>

            {/* Charts */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
                <h2 className="text-sm font-semibold text-rp-text">
                  Top Feature Importance Drivers
                </h2>
                <p className="mt-0.5 text-xs text-rp-muted">
                  Relative contribution of journey, delay-history, weather, and
                  congestion features
                </p>
                <div className="mt-4 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={overview.featureImportance || []}
                      layout="vertical"
                      margin={{ left: 30 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E3" />
                      <XAxis type="number" tick={{ fontSize: 11, fill: '#546E7A' }} />
                      <YAxis
                        type="category"
                        dataKey="feature"
                        width={150}
                        tick={{ fontSize: 11, fill: '#263238' }}
                      />
                      <Tooltip />
                      <Bar dataKey="importance" fill="#145A43" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
                <h2 className="text-sm font-semibold text-rp-text">
                  Average Network Delay (Minutes)
                </h2>
                <p className="mt-0.5 text-xs text-rp-muted">
                  2-hour interval delay trend across monitored rail corridors
                </p>
                <div className="mt-4 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={overview.accuracyTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E3" />
                      <XAxis dataKey="hour" tick={{ fontSize: 12, fill: '#546E7A' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#546E7A' }} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="avgDelay"
                        stroke="#E5A12B"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#E5A12B' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Season / Train-Type Breakdown & Delay Propagation */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-rp-text">
                      Error Breakdown by Season & Train Type
                    </h2>
                    <p className="text-xs text-rp-muted">
                      Baseline vs. ML MAE across operating conditions
                    </p>
                  </div>
                  <div className="inline-flex rounded-md border border-rp-border bg-rp-bg p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setBreakdownTab('season')}
                      className={`rounded px-2.5 py-1 font-medium ${
                        breakdownTab === 'season'
                          ? 'bg-rp-card text-rp-primary shadow-xs'
                          : 'text-rp-muted hover:text-rp-text'
                      }`}
                    >
                      By Season
                    </button>
                    <button
                      type="button"
                      onClick={() => setBreakdownTab('train')}
                      className={`rounded px-2.5 py-1 font-medium ${
                        breakdownTab === 'train'
                          ? 'bg-rp-card text-rp-primary shadow-xs'
                          : 'text-rp-muted hover:text-rp-text'
                      }`}
                    >
                      By Train Type
                    </button>
                  </div>
                </div>
                <DataTable
                  columns={breakdownColumns}
                  data={breakdownData}
                  keyField="group"
                />
              </div>

              <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
                <h2 className="text-sm font-semibold text-rp-text">
                  Downstream Delay Propagation (BRC &rarr; MMCT)
                </h2>
                <p className="mt-0.5 text-xs text-rp-muted">
                  Static baseline (+24m held constant) vs. ML recovery propagation
                </p>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={overview.delayPropagation || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E3" />
                      <XAxis dataKey="station" tick={{ fontSize: 10, fill: '#546E7A' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#546E7A' }} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="baselineDelay"
                        name="Baseline Delay (min)"
                        stroke="#D9534F"
                        strokeDasharray="4 4"
                        strokeWidth={2}
                      />
                      <Line
                        type="monotone"
                        dataKey="mlDelay"
                        name="ML Predicted Delay (min)"
                        stroke="#145A43"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#145A43' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}
