import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { PageHeader, LoadingSpinner, ErrorMessage } from '../../components';
import { railService } from '../../services/railService';

export default function AdminAnalytics() {
  const [overview, setOverview] = useState(null);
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

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Admin Portal"
        title="Corridor Delay Analytics"
        subtitle="Average corridor delay progression and ETA model calibration metrics."
      />

      {error && <ErrorMessage message={error} onRetry={loadAnalytics} />}

      {loading ? (
        <LoadingSpinner label="Loading analytics charts..." />
      ) : (
        overview && (
          <div className="rounded-lg border border-rp-border bg-rp-card p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-rp-text">
              Average Network Delay (Minutes)
            </h2>
            <p className="mt-0.5 text-xs text-rp-muted">
              2-hour interval delay trend across monitored rail corridors
            </p>
            <div className="mt-4 h-80">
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
        )
      )}
    </div>
  );
}
