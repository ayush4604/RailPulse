import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  PageHeader,
  LoadingSpinner,
  EmptyState,
  ErrorMessage,
  StatusBadge,
  StaggerContainer,
  StaggerItem,
} from '../../components';
import { RP_SPRING_GENTLE } from '../../components/motion/MotionPrimitives';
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
    <div className="space-y-6">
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
        <StaggerContainer className="space-y-3">
          {alerts.map((alert) => (
            <StaggerItem key={alert.id}>
              <motion.div
                whileHover={{ y: -2, boxShadow: '0 6px 16px rgba(38, 50, 56, 0.06)' }}
                transition={RP_SPRING_GENTLE}
                className="rounded-lg border border-rp-border bg-rp-card p-4 shadow-xs transition-colors hover:border-rp-secondary"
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
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      )}
    </div>
  );
}
