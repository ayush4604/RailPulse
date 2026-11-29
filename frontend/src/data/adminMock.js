export const ADMIN_STATS_MOCK = {
  activeTrains: 1428,
  onTimePercentage: 84.6,
  avgPredictionErrorMin: 3.2,
  activeAlerts: 14,
};

export const ETA_ACCURACY_TREND_MOCK = [
  { hour: '04:00', accuracy: 93.2, avgDelay: 7.4 },
  { hour: '06:00', accuracy: 91.8, avgDelay: 9.1 },
  { hour: '08:00', accuracy: 89.5, avgDelay: 12.6 },
  { hour: '10:00', accuracy: 91.0, avgDelay: 10.8 },
  { hour: '12:00', accuracy: 94.1, avgDelay: 8.2 },
  { hour: '14:00', accuracy: 94.8, avgDelay: 6.9 },
];

export const DELAY_CAUSE_BREAKDOWN_MOCK = [
  { cause: 'Section Congestion', count: 42 },
  { cause: 'Weather / Fog', count: 29 },
  { cause: 'Signal / Track Maint.', count: 18 },
  { cause: 'Platform Hold', count: 11 },
];

export const SYSTEM_LOGS_MOCK = [
  {
    id: 'LOG-901',
    timestamp: '10:26:14',
    service: 'ETA-Engine',
    event: 'Batch recalculation completed for 1,428 active trips',
    status: 'on_time',
  },
  {
    id: 'LOG-902',
    timestamp: '10:21:05',
    service: 'Telemetry-Ingest',
    event: 'Delayed heartbeat from Western Zone relay (recovered in 4s)',
    status: 'delayed',
  },
  {
    id: 'LOG-903',
    timestamp: '10:15:40',
    service: 'Alert-Dispatcher',
    event: 'Published 18 platform & ETA notifications to Passenger Portal',
    status: 'on_time',
  },
  {
    id: 'LOG-904',
    timestamp: '10:08:12',
    service: 'Schedule-Sync',
    event: 'Manual override applied for 12138 Punjab Mail (+95 min)',
    status: 'critical_delay',
  },
];
