export const ADMIN_STATS_MOCK = {
  activeTrains: 1428,
  onTimePercentage: 84.6,
  avgPredictionErrorMin: 3.4,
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

export const MODEL_COMPARISON_MOCK = [
  {
    id: 'baseline',
    model: 'Baseline (Scheduled + Current Delay)',
    mae: 14.8,
    rmse: 21.6,
    r2: 0.64,
    within5Min: '28%',
    within10Min: '51%',
    within15Min: '69%',
    status: 'delayed',
    role: 'Benchmark',
  },
  {
    id: 'linear',
    model: 'Linear Regression',
    mae: 8.4,
    rmse: 12.1,
    r2: 0.81,
    within5Min: '46%',
    within10Min: '72%',
    within15Min: '86%',
    status: 'boarding',
    role: 'Linear Candidate',
  },
  {
    id: 'rf',
    model: 'Random Forest Regression',
    mae: 4.9,
    rmse: 7.3,
    r2: 0.91,
    within5Min: '68%',
    within10Min: '87%',
    within15Min: '94%',
    status: 'on_time',
    role: 'Ensemble Candidate',
  },
  {
    id: 'gbr',
    model: 'Gradient Boosting Regression',
    mae: 3.4,
    rmse: 5.2,
    r2: 0.94,
    within5Min: '76%',
    within10Min: '92%',
    within15Min: '97%',
    status: 'on_time',
    role: 'Primary Candidate',
  },
];

export const FEATURE_IMPORTANCE_MOCK = [
  { feature: 'Current_Delay_Minutes', importance: 0.31 },
  { feature: 'Distance_Remaining_KM', importance: 0.21 },
  { feature: 'Route_Congestion', importance: 0.14 },
  { feature: 'Previous_Station_Delay', importance: 0.11 },
  { feature: 'Route_Historical_Delay', importance: 0.09 },
  { feature: 'Weather / Rainfall / Fog', importance: 0.07 },
  { feature: 'Stops_Remaining', importance: 0.04 },
  { feature: 'Season / Peak_Hour', importance: 0.03 },
];

export const SEASON_ERROR_BREAKDOWN_MOCK = [
  { group: 'Summer (Clear)', baselineMae: 9.2, mlMae: 2.6, rmse: 3.9, within10Min: '96%' },
  { group: 'Monsoon (Heavy Rain)', baselineMae: 16.4, mlMae: 3.8, rmse: 5.7, within10Min: '90%' },
  { group: 'Winter (Dense Fog)', baselineMae: 21.5, mlMae: 4.5, rmse: 6.8, within10Min: '85%' },
];

export const TRAIN_TYPE_ERROR_BREAKDOWN_MOCK = [
  { group: 'Vande Bharat', baselineMae: 6.8, mlMae: 2.1, rmse: 3.1, within10Min: '97%' },
  { group: 'Rajdhani / Shatabdi', baselineMae: 11.4, mlMae: 2.9, rmse: 4.4, within10Min: '94%' },
  { group: 'Superfast Express', baselineMae: 15.9, mlMae: 3.7, rmse: 5.6, within10Min: '90%' },
  { group: 'Mail / Express', baselineMae: 19.8, mlMae: 4.6, rmse: 6.9, within10Min: '84%' },
];

export const DELAY_PROPAGATION_MOCK = [
  { station: 'Vadodara (BRC)', baselineDelay: 24, mlDelay: 24 },
  { station: 'Bharuch (BH)', baselineDelay: 24, mlDelay: 21 },
  { station: 'Surat (ST)', baselineDelay: 24, mlDelay: 17 },
  { station: 'Valsad (BL)', baselineDelay: 24, mlDelay: 13 },
  { station: 'Borivali (BVI)', baselineDelay: 24, mlDelay: 9 },
  { station: 'Mumbai (MMCT)', baselineDelay: 24, mlDelay: 7 },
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
