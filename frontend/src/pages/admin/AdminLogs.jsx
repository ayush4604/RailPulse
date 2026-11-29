import { useEffect, useState } from 'react';
import {
  PageHeader,
  DataTable,
  StatusBadge,
  ErrorMessage,
} from '../../components';
import { railService } from '../../services/railService';

export default function AdminLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await railService.getAdminOverview();
      setLogs(data.logs);
    } catch (err) {
      setError(err.message || 'Unable to load system logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const columns = [
    { key: 'id', label: 'Log ID' },
    { key: 'timestamp', label: 'Timestamp' },
    {
      key: 'service',
      label: 'Service',
      render: (row) => (
        <span className="font-medium text-rp-primary">{row.service}</span>
      ),
    },
    { key: 'event', label: 'Event' },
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
        title="System Alerts & Event Logs"
        subtitle="Audit trail of ETA prediction runs, telemetry relays, and operator overrides."
      />

      {error && <ErrorMessage message={error} onRetry={loadLogs} />}

      <DataTable columns={columns} data={logs} loading={loading} />
    </div>
  );
}
