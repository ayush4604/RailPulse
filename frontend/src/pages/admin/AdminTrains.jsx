import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RefreshCw, Megaphone, SlidersHorizontal } from 'lucide-react';
import {
  PageHeader,
  SearchBar,
  DataTable,
  StatusBadge,
  ErrorMessage,
  ConfirmationModal,
} from '../../components';
import { RP_SPRING_SNAPPY } from '../../components/motion/MotionPrimitives';
import { railService } from '../../services/railService';

export default function AdminTrains() {
  const [trains, setTrains] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTrain, setSelectedTrain] = useState(null);

  // Manual Delay Override state
  const [overrideTrain, setOverrideTrain] = useState(null);
  const [overrideDelayMins, setOverrideDelayMins] = useState(15);

  // Broadcast Alert state
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertSeverity, setAlertSeverity] = useState('warning');
  const [broadcastFeedback, setBroadcastFeedback] = useState('');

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

  const handleRecalculateConfirm = async () => {
    const target = selectedTrain;
    setSelectedTrain(null);
    if (target) {
      try {
        await railService.recalculateTrain(target.trainNumber);
      } catch (err) {
        setError(err.message || 'Unable to recalculate ETA.');
      }
    }
    loadTrains(query);
  };

  const handleApplyOverride = async (e) => {
    e.preventDefault();
    if (!overrideTrain) return;
    const mins = Number(overrideDelayMins) || 0;
    const nextStatus =
      mins > 25 ? 'critical_delay' : mins > 5 ? 'delayed' : 'on_time';

    try {
      const updated = await railService.overrideTrainDelay(
        overrideTrain.trainNumber,
        mins
      );
      if (updated) {
        setTrains((prev) =>
          prev.map((t) =>
            t.trainNumber === overrideTrain.trainNumber ? updated : t
          )
        );
      } else {
        setTrains((prev) =>
          prev.map((t) =>
            t.trainNumber === overrideTrain.trainNumber
              ? { ...t, delayMinutes: mins, status: nextStatus }
              : t
          )
        );
        await railService.publishAlert({
          title: `Schedule Override: ${overrideTrain.trainNumber} ${overrideTrain.name}`,
          message: `Dispatcher updated delay to +${mins} mins due to operational control.`,
          severity: mins > 25 ? 'danger' : 'warning',
          portal: 'passenger',
        });
      }
      setBroadcastFeedback(
        `Applied +${mins} min override to ${overrideTrain.trainNumber} and notified passengers.`
      );
    } catch (err) {
      setError(err.message || 'Failed to apply delay override.');
    } finally {
      setOverrideTrain(null);
    }
  };

  const handleBroadcastSubmit = async (e) => {
    e.preventDefault();
    if (!alertTitle.trim() || !alertMessage.trim()) return;
    try {
      await railService.publishAlert({
        title: alertTitle.trim(),
        message: alertMessage.trim(),
        severity: alertSeverity,
        portal: 'passenger',
      });
      setAlertTitle('');
      setAlertMessage('');
      setBroadcastFeedback(
        'Service advisory published to Passenger Portal (/alerts).'
      );
    } catch (err) {
      setError(err.message || 'Failed to broadcast advisory.');
    }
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
      key: 'delayMinutes',
      label: 'Delay',
      render: (row) => (
        <span className="tabular-nums font-medium">
          {row.delayMinutes > 0 ? `+${row.delayMinutes}m` : 'On Time'}
        </span>
      ),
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
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedTrain(row);
            }}
            className="inline-flex items-center gap-1 rounded border border-rp-border bg-rp-bg px-2.5 py-1 text-xs font-medium text-rp-text hover:border-rp-primary hover:text-rp-primary"
          >
            <RefreshCw className="h-3 w-3" />
            Recalculate
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={(e) => {
              e.stopPropagation();
              setOverrideTrain(row);
              setOverrideDelayMins(row.delayMinutes || 15);
            }}
            className="inline-flex items-center gap-1 rounded border border-rp-border bg-white px-2.5 py-1 text-xs font-medium text-rp-text hover:border-rp-warning hover:text-amber-800"
          >
            <SlidersHorizontal className="h-3 w-3" />
            Override
          </motion.button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Admin Portal > Fleet & ETA Monitor"
        title="Fleet & ETA Monitor"
        subtitle="Monitor live locomotive telemetry, override delays, and broadcast advisories to passengers."
      />

      {error && <ErrorMessage message={error} onRetry={() => loadTrains(query)} />}

      <AnimatePresence>
        {broadcastFeedback && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-rp-primary"
          >
            {broadcastFeedback}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Broadcast Passenger Advisory */}
      <section className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
        <div className="flex items-center gap-2 border-b border-rp-border pb-3">
          <Megaphone className="h-4 w-4 text-rp-primary" />
          <h2 className="text-sm font-semibold text-rp-text">
            Broadcast Disruption Advisory to Passenger Portal
          </h2>
        </div>

        <form
          onSubmit={handleBroadcastSubmit}
          className="mt-4 grid gap-3 sm:grid-cols-12"
        >
          <input
            type="text"
            value={alertTitle}
            onChange={(e) => setAlertTitle(e.target.value)}
            placeholder="Advisory Title (e.g. Track Maintenance near Bharuch)"
            className="rounded-md border border-rp-border bg-rp-bg px-3 py-2 text-xs text-rp-text focus:border-rp-primary focus:bg-white focus:outline-none sm:col-span-4"
          />
          <input
            type="text"
            value={alertMessage}
            onChange={(e) => setAlertMessage(e.target.value)}
            placeholder="Message (e.g. Expect +15 min delay on Western Corridor)"
            className="rounded-md border border-rp-border bg-rp-bg px-3 py-2 text-xs text-rp-text focus:border-rp-primary focus:bg-white focus:outline-none sm:col-span-5"
          />
          <select
            value={alertSeverity}
            onChange={(e) => setAlertSeverity(e.target.value)}
            className="rounded-md border border-rp-border bg-rp-bg px-2.5 py-2 text-xs text-rp-text sm:col-span-1"
          >
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="danger">Critical</option>
          </select>
          <motion.button
            type="submit"
            whileTap={{ scale: 0.96 }}
            className="rounded-md bg-rp-primary px-4 py-2 text-xs font-semibold text-white hover:bg-rp-primary-dark sm:col-span-2"
          >
            Publish Alert
          </motion.button>
        </form>
      </section>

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

      {/* Manual Delay Override Modal */}
      <AnimatePresence>
        {overrideTrain && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.93, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={RP_SPRING_SNAPPY}
              onSubmit={handleApplyOverride}
              className="w-full max-w-md rounded-xl border border-rp-border bg-rp-card p-5 shadow-xl"
            >
              <h3 className="text-base font-semibold text-rp-text">
                Manual Delay Override — {overrideTrain.trainNumber}
              </h3>
              <p className="mt-1 text-xs text-rp-muted">
                {overrideTrain.name} &middot; Current: +{overrideTrain.delayMinutes} min
              </p>

              <div className="mt-4">
                <label className="mb-1 block text-xs font-medium text-rp-muted">
                  Override Delay (Minutes)
                </label>
                <input
                  type="number"
                  min={0}
                  max={360}
                  value={overrideDelayMins}
                  onChange={(e) => setOverrideDelayMins(e.target.value)}
                  className="w-full rounded-md border border-rp-border bg-rp-bg px-3 py-2 text-sm text-rp-text focus:border-rp-primary focus:outline-none"
                />
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setOverrideTrain(null)}
                  className="rounded-md border border-rp-border bg-rp-card px-3.5 py-2 text-xs font-medium text-rp-text hover:bg-rp-bg"
                >
                  Cancel
                </motion.button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.95 }}
                  className="rounded-md bg-rp-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-rp-primary-dark"
                >
                  Apply & Notify
                </motion.button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
