import { useEffect, useState } from 'react';
import {
  PageHeader,
  LoadingSpinner,
  EmptyState,
  ErrorMessage,
  StatusBadge,
} from '../../components';
import { railService } from '../../services/railService';

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAlerts = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await railService.getNotifications('passenger');
      setAlerts(data);
    } catch (err) {
      setError(err.message || 'Unable to load service alerts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  const severityToStatus = (severity) => {
    if (severity === 'danger') return 'critical_delay';
    if (severity === 'warning') return 'delayed';
    return 'on_time';
  };

  return (
    <div className="space-y-6 animate-rp-fade-up">
      <PageHeader
        breadcrumb="Delays & Help"
        title="Train Delays & Important Messages"
        subtitle="Easy-to-read updates about late trains, platform changes, and weather."
      />

      {error && <ErrorMessage message={error} onRetry={fetchAlerts} />}

      {loading ? (
        <LoadingSpinner />
      ) : alerts.length === 0 ? (
        <EmptyState
          title="No active service alerts"
          description="All monitored corridors are currently operating normally."
        />
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="rounded-lg border border-rp-border bg-rp-card p-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-rp-text">
                  {alert.title}
                </h3>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    status={severityToStatus(alert.severity)}
                    label={alert.severity.toUpperCase()}
                  />
                  <span className="text-xs text-rp-muted">{alert.timestamp}</span>
                </div>
              </div>
              <p className="mt-2 text-sm text-rp-muted">{alert.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
