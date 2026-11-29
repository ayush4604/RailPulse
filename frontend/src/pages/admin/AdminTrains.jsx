import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  PageHeader,
  SearchBar,
  DataTable,
  StatusBadge,
  ErrorMessage,
  ConfirmationModal,
} from '../../components';
import { railService } from '../../services/railService';

export default function AdminTrains() {
  const [trains, setTrains] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTrain, setSelectedTrain] = useState(null);

  const loadTrains = async (searchText = query) => {
    setLoading(true);
    setError('');
    try {
      const data = await railService.getTrains(searchText);
      setTrains(data);
    } catch (err) {
      setError(err.message || 'Unable to load fleet data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrains('');
  }, []);

  const handleRecalculateConfirm = () => {
    setSelectedTrain(null);
    loadTrains(query);
  };

  const columns = [
    {
      key: 'trainNumber',
      label: 'Train No.',
      render: (row) => (
        <span className="font-semibold text-rp-primary">{row.trainNumber}</span>
      ),
    },
    { key: 'name', label: 'Train Name' },
    { key: 'currentStation', label: 'Current Location' },
    {
      key: 'speedKmph',
      label: 'Speed',
      render: (row) => <span>{row.speedKmph} km/h</span>,
    },
    {
      key: 'confidence',
      label: 'ETA Confidence',
      render: (row) => <span className="font-medium">{row.confidence}%</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      label: 'Action',
      render: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedTrain(row);
          }}
          className="inline-flex items-center gap-1 rounded border border-rp-border bg-rp-bg px-2.5 py-1 text-xs font-medium text-rp-text hover:border-rp-primary hover:text-rp-primary"
        >
          <RefreshCw className="h-3 w-3" />
          Recalculate
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Admin Portal"
        title="Fleet & ETA Monitor"
        subtitle="Monitor live locomotive telemetry, prediction confidence, and trigger ETA recalculation."
      />

      {error && <ErrorMessage message={error} onRetry={() => loadTrains(query)} />}

      <div className="rounded-lg border border-rp-border bg-rp-card p-4">
        <SearchBar
          value={query}
          onChange={(val) => {
            setQuery(val);
            loadTrains(val);
          }}
          placeholder="Filter fleet by train number, name, or station..."
          className="max-w-md"
        />
      </div>

      <DataTable columns={columns} data={trains} loading={loading} />

      <ConfirmationModal
        isOpen={Boolean(selectedTrain)}
        title="Recalculate Train ETA"
        message={
          selectedTrain
            ? `Trigger an immediate ETA recalculation for ${selectedTrain.trainNumber} (${selectedTrain.name}) using the latest section telemetry?`
            : ''
        }
        confirmLabel="Recalculate ETA"
        onConfirm={handleRecalculateConfirm}
        onCancel={() => setSelectedTrain(null)}
      />
    </div>
  );
}
