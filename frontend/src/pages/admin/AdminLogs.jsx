import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Download } from 'lucide-react';
import {
  PageHeader,
  DataTable,
  StatusBadge,
  ErrorMessage,
} from '../../components';
import { railService } from '../../services/railService';

function exportLogsCsv(logs) {
  if (!logs.length) return;
  const headers = ['id', 'timestamp', 'service', 'event', 'status'];
  const csv = [
    headers.join(','),
    ...logs.map((row) =>
      headers.map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(',')
    ),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'railpulse_system_logs.csv';
  a.click();
  URL.revokeObjectURL(url);
}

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
        breadcrumb="Admin Portal > System Logs"
        title="System Alerts & Event Logs"
        subtitle="Audit trail of ETA prediction runs, telemetry relays, and operator overrides."
        actions={
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            disabled={!logs.length}
            onClick={() => exportLogsCsv(logs)}
            className="inline-flex items-center gap-1.5 rounded-md border border-rp-border bg-rp-card px-3 py-2 text-xs font-semibold text-rp-text hover:border-rp-primary hover:text-rp-primary disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export Logs CSV
          </motion.button>
        }
      />

      {error && <ErrorMessage message={error} onRetry={loadLogs} />}

      <DataTable columns={columns} data={logs} loading={loading} />
    </div>
  );
}
