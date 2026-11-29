import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Upload, ShieldCheck, AlertTriangle } from 'lucide-react';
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
  SegmentedPillGroup,
  ScrollReveal,
} from '../../components';
import { RP_EASE } from '../../components/motion/MotionPrimitives';
import { railService } from '../../services/railService';

const SAMPLE_CSV = `Train_Number,Current_Station,Distance_Remaining_KM,Stops_Remaining,Current_Delay_Minutes,Weather_Condition,Route_Congestion,Actual_Time_Remaining_Minutes
12952,BRC,394,4,4,Clear,Low,282
12952,ST,264,2,7,Clear,Low,141
12901,RTM,240,4,32,Heavy Rain,High,192
12926,AGC,1350,14,95,Dense Fog,Moderate,980`;

const LEAKAGE_COLUMNS = [
  'actual_arrival_time',
  'future_station_delay',
  'final_delay_minutes',
];

const BREAKDOWN_TABS = [
  { value: 'season', label: 'By Season' },
  { value: 'train', label: 'By Train Type' },
];

function downloadCsv(filename, rows) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminAnalytics() {
  const [overview, setOverview] = useState(null);
  const [breakdownTab, setBreakdownTab] = useState('season');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [datasetPreview, setDatasetPreview] = useState(null);

  const parseCsvPreview = (text, fileName) => {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return;
    const headers = lines[0].split(',').map((h) => h.trim());
    const rows = lines.slice(1).map((line) => {
      const vals = line.split(',');
      const obj = {};
      headers.forEach((h, i) => {
        obj[h] = vals[i]?.trim() ?? '';
      });
      return obj;
    });
    const missingCount = rows.reduce(
      (acc, r) => acc + headers.filter((h) => r[h] === '').length,
      0
    );
    const leakageHits = headers.filter((h) =>
      LEAKAGE_COLUMNS.includes(h.toLowerCase())
    );
    setDatasetPreview({
      fileName,
      headers,
      rows: rows.slice(0, 5),
      totalRows: rows.length,
      missingCount,
      leakageHits,
    });
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      parseCsvPreview(String(evt.target?.result || ''), file.name);
    };
    reader.readAsText(file);
  };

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
        actions={
          overview && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() =>
                downloadCsv(
                  'railpulse_model_evaluation.csv',
                  overview.modelComparison || []
                )
              }
              className="inline-flex items-center gap-1.5 rounded-md border border-rp-border bg-rp-card px-3 py-2 text-xs font-semibold text-rp-text hover:border-rp-primary hover:text-rp-primary"
            >
              <Download className="h-3.5 w-3.5" />
              Export Evaluation CSV
            </motion.button>
          )
        }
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
            <ScrollReveal className="grid gap-6 lg:grid-cols-2">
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
            </ScrollReveal>

            {/* Season / Train-Type Breakdown & Delay Propagation */}
            <ScrollReveal className="grid gap-6 lg:grid-cols-2">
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
                  <SegmentedPillGroup
                    options={BREAKDOWN_TABS}
                    value={breakdownTab}
                    onChange={setBreakdownTab}
                    layoutId="adminAnalyticsBreakdownPill"
                    variant="box"
                  />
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
            </ScrollReveal>

            {/* Dataset Upload & Leakage Validation Preview */}
            <ScrollReveal className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rp-border pb-4">
                <div>
                  <h2 className="text-sm font-semibold text-rp-text">
                    Dataset Upload & Leakage Validation Preview
                  </h2>
                  <p className="text-xs text-rp-muted">
                    Upload a CSV journey dataset to inspect missing values and
                    verify no post-prediction leakage columns are present
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() =>
                      parseCsvPreview(SAMPLE_CSV, 'sample_journey_dataset.csv')
                    }
                    className="rounded-md border border-rp-border bg-rp-bg px-3 py-1.5 text-xs font-semibold text-rp-text hover:border-rp-primary"
                  >
                    Load Sample CSV
                  </motion.button>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-rp-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-rp-primary-dark">
                    <Upload className="h-3.5 w-3.5" />
                    Upload CSV
                    <input
                      type="file"
                      accept=".csv"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {datasetPreview ? (
                  <motion.div
                    key={datasetPreview.fileName}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25, ease: RP_EASE }}
                    className="mt-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <span className="rounded border border-rp-border bg-rp-bg px-2.5 py-1 font-medium">
                        File: <strong>{datasetPreview.fileName}</strong>
                      </span>
                      <span className="rounded border border-rp-border bg-rp-bg px-2.5 py-1">
                        Rows: <strong>{datasetPreview.totalRows}</strong> &middot;
                        Columns: <strong>{datasetPreview.headers.length}</strong>
                      </span>
                      <span className="rounded border border-rp-border bg-rp-bg px-2.5 py-1">
                        Missing Cells: <strong>{datasetPreview.missingCount}</strong>
                      </span>
                      {datasetPreview.leakageHits.length === 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-rp-primary">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Leakage Check Passed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 font-semibold text-rp-danger">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Leakage Columns Found: {datasetPreview.leakageHits.join(', ')}
                        </span>
                      )}
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-rp-border">
                      <table className="min-w-full divide-y divide-rp-border text-left text-xs">
                        <thead className="bg-rp-bg">
                          <tr>
                            {datasetPreview.headers.map((h) => (
                              <th
                                key={h}
                                className="whitespace-nowrap px-3 py-2 font-semibold text-rp-muted"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-rp-border bg-white">
                          {datasetPreview.rows.map((r, i) => (
                            <tr key={i}>
                              {datasetPreview.headers.map((h) => (
                                <td
                                  key={h}
                                  className="whitespace-nowrap px-3 py-2 text-rp-text tabular-nums"
                                >
                                  {r[h]}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </motion.div>
                ) : (
                  <p className="mt-4 text-xs text-rp-muted">
                    Click <strong>Load Sample CSV</strong> or upload your own{' '}
                    <code>.csv</code> file to validate dataset schema before training.
                  </p>
                )}
              </AnimatePresence>
            </ScrollReveal>
          </>
        )
      )}
    </div>
  );
}
