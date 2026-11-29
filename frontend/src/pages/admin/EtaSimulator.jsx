import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Sliders,
  RotateCcw,
  Clock,
  TrendingUp,
  AlertTriangle,
  Play,
  Pause,
  SkipForward,
  TrainFront,
} from 'lucide-react';
import { PageHeader, StatusBadge, AnimatedCounter } from '../../components';
import { RP_EASE } from '../../components/motion/MotionPrimitives';

const REPLAY_STEPS = [
  {
    station: 'New Delhi (NDLS)',
    obsTime: '16:55',
    currentDelay: 0,
    baselineEta: '08:35 AM',
    mlEta: '08:35 AM',
    range: '08:32 – 08:38 AM',
    note: 'Departed on schedule; clear corridor ahead.',
  },
  {
    station: 'Kota Junction (KOTA)',
    obsTime: '21:12',
    currentDelay: 7,
    baselineEta: '08:42 AM',
    mlEta: '08:39 AM',
    range: '08:35 – 08:44 AM',
    note: 'Minor signal hold (+7m); ML expects 3m recovery.',
  },
  {
    station: 'Ratlam Junction (RTM)',
    obsTime: '00:28',
    currentDelay: 16,
    baselineEta: '08:51 AM',
    mlEta: '08:46 AM',
    range: '08:40 – 08:53 AM',
    note: 'Light rain & speed restriction (+16m observed).',
  },
  {
    station: 'Vadodara Junction (BRC)',
    obsTime: '03:50',
    currentDelay: 12,
    baselineEta: '08:47 AM',
    mlEta: '08:43 AM',
    range: '08:38 – 08:49 AM',
    note: 'Recovered 4m on express track; priority green.',
  },
  {
    station: 'Surat Junction (ST)',
    obsTime: '06:21',
    currentDelay: 7,
    baselineEta: '08:42 AM',
    mlEta: '08:42 AM',
    range: '08:37 – 08:47 AM',
    note: 'Approaching Surat PF 1; 98% on-time confidence.',
  },
  {
    station: 'Mumbai Central (MMCT)',
    obsTime: '08:41',
    currentDelay: 6,
    baselineEta: '08:41 AM',
    mlEta: '08:41 AM',
    range: 'Actual Arrival',
    note: 'Journey completed within predicted ML window.',
  },
];

const PRESETS = {
  proposal: {
    label: 'Proposal Example (12901 • Monsoon / Heavy Rain)',
    trainNumber: '12901',
    scheduledMinutes: 19 * 60, // 7:00 PM
    currentDelay: 32,
    distanceRemaining: 240,
    stopsRemaining: 4,
    routeHistoricalDelay: 18,
    weather: 'heavy_rain',
    congestion: 'high',
    season: 'monsoon',
  },
  rajdhani: {
    label: '12952 Mumbai Tejas Rajdhani (Clear / Recovery)',
    trainNumber: '12952',
    scheduledMinutes: 8 * 60 + 35, // 08:35 AM
    currentDelay: 11,
    distanceRemaining: 264,
    stopsRemaining: 2,
    routeHistoricalDelay: 4,
    weather: 'clear',
    congestion: 'low',
    season: 'winter',
  },
  paschim: {
    label: '12926 Paschim Express (Dense Fog)',
    trainNumber: '12926',
    scheduledMinutes: 6 * 60 + 50, // 06:50 AM
    currentDelay: 38,
    distanceRemaining: 190,
    stopsRemaining: 5,
    routeHistoricalDelay: 14,
    weather: 'dense_fog',
    congestion: 'moderate',
    season: 'winter',
  },
};

function formatClock(totalMinutes) {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

export default function EtaSimulator() {
  const [presetKey, setPresetKey] = useState('proposal');
  const [state, setState] = useState(PRESETS.proposal);
  const [replayIdx, setReplayIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = setInterval(() => {
      setReplayIdx((prev) => {
        if (prev >= REPLAY_STEPS.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1500);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const applyPreset = (key) => {
    setPresetKey(key);
    setState(PRESETS[key]);
  };

  const simulation = useMemo(() => {
    const weatherPenalty =
      state.weather === 'dense_fog'
        ? 12
        : state.weather === 'heavy_rain'
          ? 7
          : state.weather === 'light_rain'
            ? 3
            : -2;

    const congestionPenalty =
      state.congestion === 'high' ? 6 : state.congestion === 'moderate' ? 2 : -2;

    const histAdjustment = Math.round((state.routeHistoricalDelay - 10) * 0.25);
    const additionalDelay = weatherPenalty + congestionPenalty + histAdjustment;
    const totalExpectedDelay = Math.max(0, state.currentDelay + additionalDelay);

    const scheduledRemaining = Math.round(
      (state.distanceRemaining / 95) * 60 + state.stopsRemaining * 3
    );
    const predictedRemainingMinutes = Math.max(
      10,
      scheduledRemaining + totalExpectedDelay
    );

    const baselineEtaMinutes = state.scheduledMinutes + state.currentDelay;
    const mlEtaMinutes = state.scheduledMinutes + totalExpectedDelay;
    const spread = Math.max(3, Math.round(4 + Math.abs(additionalDelay) * 0.4));

    return {
      baselineEta: formatClock(baselineEtaMinutes),
      mlEta: formatClock(mlEtaMinutes),
      scheduledEta: formatClock(state.scheduledMinutes),
      rangeLow: formatClock(mlEtaMinutes - spread),
      rangeHigh: formatClock(mlEtaMinutes + spread),
      predictedRemainingMinutes,
      totalExpectedDelay,
      additionalDelay,
      weatherPenalty,
      congestionPenalty,
      histAdjustment,
      status:
        totalExpectedDelay > 20
          ? 'critical_delay'
          : totalExpectedDelay > 5
            ? 'delayed'
            : 'on_time',
    };
  }, [state]);

  const replayProgressPct = Math.round(
    (replayIdx / (REPLAY_STEPS.length - 1)) * 100
  );

  const factorRows = [
    { label: 'Current Observed Delay', mins: state.currentDelay, barColor: 'bg-slate-500' },
    {
      label: 'Weather & Visibility Impact',
      mins: simulation.weatherPenalty,
      barColor: simulation.weatherPenalty > 0 ? 'bg-rp-warning' : 'bg-rp-primary',
    },
    {
      label: 'Route Congestion Impact',
      mins: simulation.congestionPenalty,
      barColor: simulation.congestionPenalty > 0 ? 'bg-rp-danger' : 'bg-rp-primary',
    },
    {
      label: 'Historical Route Pattern',
      mins: simulation.histAdjustment,
      barColor: simulation.histAdjustment > 0 ? 'bg-rp-warning' : 'bg-rp-secondary',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Admin Portal > ETA Simulator & Replay"
        title="Dynamic ETA Simulator & What-If Replay"
        subtitle="Test how current delay, route congestion, weather, and historical patterns shift Predicted Remaining Time and ETA."
        actions={
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => applyPreset(presetKey)}
            className="inline-flex items-center gap-1.5 rounded-md border border-rp-border bg-rp-card px-3 py-2 text-xs font-semibold text-rp-text hover:border-rp-primary hover:text-rp-primary"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Preset
          </motion.button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rp-warning" />
        <p>
          <strong>Simulated Prototype Mode:</strong> Calculations below are
          client-side illustrative simulations demonstrating the Baseline vs. ML
          Dynamic ETA formulation before connecting to a trained FastAPI model.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Input Controls */}
        <div className="space-y-4 rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-rp-border pb-3">
            <Sliders className="h-4 w-4 text-rp-primary" />
            <h2 className="text-sm font-semibold text-rp-text">
              Observation Input Features
            </h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-rp-muted">
              Scenario Preset
            </label>
            <select
              value={presetKey}
              onChange={(e) => applyPreset(e.target.value)}
              className="w-full rounded-md border border-rp-border bg-rp-bg px-3 py-2 text-xs font-medium text-rp-text focus:border-rp-primary focus:outline-none"
            >
              {Object.entries(PRESETS).map(([key, p]) => (
                <option key={key} value={key}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-rp-muted">
                Current_Delay_Minutes ({state.currentDelay}m)
              </label>
              <input
                type="range"
                min={0}
                max={120}
                value={state.currentDelay}
                onChange={(e) =>
                  setState((s) => ({ ...s, currentDelay: Number(e.target.value) }))
                }
                className="w-full accent-rp-primary"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-rp-muted">
                Distance_Remaining_KM ({state.distanceRemaining} km)
              </label>
              <input
                type="range"
                min={20}
                max={800}
                step={10}
                value={state.distanceRemaining}
                onChange={(e) =>
                  setState((s) => ({
                    ...s,
                    distanceRemaining: Number(e.target.value),
                  }))
                }
                className="w-full accent-rp-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-rp-muted">
                Stops_Remaining
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={state.stopsRemaining}
                onChange={(e) =>
                  setState((s) => ({
                    ...s,
                    stopsRemaining: Number(e.target.value),
                  }))
                }
                className="w-full rounded-md border border-rp-border bg-rp-bg px-3 py-1.5 text-sm text-rp-text"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-rp-muted">
                Route_Historical_Delay (min)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={state.routeHistoricalDelay}
                onChange={(e) =>
                  setState((s) => ({
                    ...s,
                    routeHistoricalDelay: Number(e.target.value),
                  }))
                }
                className="w-full rounded-md border border-rp-border bg-rp-bg px-3 py-1.5 text-sm text-rp-text"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-rp-muted">
                Weather
              </label>
              <select
                value={state.weather}
                onChange={(e) => setState((s) => ({ ...s, weather: e.target.value }))}
                className="w-full rounded-md border border-rp-border bg-rp-bg px-2 py-1.5 text-xs text-rp-text"
              >
                <option value="clear">Clear</option>
                <option value="light_rain">Light Rain</option>
                <option value="heavy_rain">Heavy Rain</option>
                <option value="dense_fog">Dense Fog</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-rp-muted">
                Congestion
              </label>
              <select
                value={state.congestion}
                onChange={(e) =>
                  setState((s) => ({ ...s, congestion: e.target.value }))
                }
                className="w-full rounded-md border border-rp-border bg-rp-bg px-2 py-1.5 text-xs text-rp-text"
              >
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="high">High</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-rp-muted">
                Season
              </label>
              <select
                value={state.season}
                onChange={(e) => setState((s) => ({ ...s, season: e.target.value }))}
                className="w-full rounded-md border border-rp-border bg-rp-bg px-2 py-1.5 text-xs text-rp-text"
              >
                <option value="winter">Winter</option>
                <option value="summer">Summer</option>
                <option value="monsoon">Monsoon</option>
              </select>
            </div>
          </div>
        </div>

        {/* Output Comparison */}
        <div className="space-y-4 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
                Traditional Baseline (Sched + Current Delay)
              </p>
              <p className="mt-2 text-2xl font-bold text-rp-text tabular-nums">
                {simulation.baselineEta}
              </p>
              <p className="mt-1 text-xs text-rp-muted">
                Scheduled: {simulation.scheduledEta} &middot; Assumes static +
                {state.currentDelay} min delay
              </p>
            </div>

            <motion.div
              layout
              className="rounded-xl border-2 border-rp-primary bg-rp-card p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-primary">
                  Dynamic ML ETA Forecast
                </p>
                <StatusBadge status={simulation.status} />
              </div>
              <p className="mt-2 text-2xl font-bold text-rp-primary tabular-nums">
                {simulation.mlEta}
              </p>
              <p className="mt-1 text-xs text-rp-text tabular-nums">
                Prediction Range:{' '}
                <strong>
                  {simulation.rangeLow} – {simulation.rangeHigh}
                </strong>
              </p>
            </motion.div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl border border-rp-border bg-rp-card p-4 shadow-xs">
              <Clock className="h-5 w-5 text-rp-secondary" />
              <div>
                <p className="text-[11px] font-semibold uppercase text-rp-muted">
                  Actual_Time_Remaining_Minutes
                </p>
                <p className="text-lg font-bold text-rp-text tabular-nums">
                  <AnimatedCounter value={simulation.predictedRemainingMinutes} /> mins
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-rp-border bg-rp-card p-4 shadow-xs">
              <TrendingUp className="h-5 w-5 text-rp-warning" />
              <div>
                <p className="text-[11px] font-semibold uppercase text-rp-muted">
                  Expected Total Delay (vs Schedule)
                </p>
                <p className="text-lg font-bold text-rp-text tabular-nums">
                  +{simulation.totalExpectedDelay} mins{' '}
                  <span className="text-xs font-normal text-rp-muted">
                    ({simulation.additionalDelay >= 0 ? '+' : ''}
                    {simulation.additionalDelay}m vs baseline)
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-rp-text">
              Factor Contribution Breakdown
            </h3>
            <div className="mt-3 space-y-3 text-xs">
              {factorRows.map((factor) => {
                const widthPct = Math.min(100, Math.max(4, Math.abs(factor.mins) * 2.2));
                return (
                  <div key={factor.label} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-rp-muted">{factor.label}</span>
                      <span className="font-semibold tabular-nums">
                        {factor.mins >= 0 ? '+' : ''}
                        {factor.mins} min
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-rp-bg">
                      <motion.div
                        animate={{ width: `${widthPct}%` }}
                        transition={{ duration: 0.35, ease: RP_EASE }}
                        className={`h-full rounded-full ${factor.barColor}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Historical Journey Replay Player */}
      <section className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rp-border pb-4">
          <div>
            <h2 className="text-sm font-semibold text-rp-text">
              Historical Journey Replay Player (12952 NDLS &rarr; MMCT)
            </h2>
            <p className="text-xs text-rp-muted">
              Step through historical observations to watch Baseline vs. ML Dynamic
              ETA update along the route
            </p>
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                if (replayIdx >= REPLAY_STEPS.length - 1) setReplayIdx(0);
                setIsPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-rp-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-rp-primary-dark"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? 'Pause' : 'Play Replay'}
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() =>
                setReplayIdx((prev) => (prev + 1) % REPLAY_STEPS.length)
              }
              className="inline-flex items-center gap-1 rounded-md border border-rp-border bg-rp-bg px-3 py-1.5 text-xs font-semibold text-rp-text hover:border-rp-primary"
            >
              <SkipForward className="h-3.5 w-3.5" />
              Next Stop
            </motion.button>
          </div>
        </div>

        {/* Visual Animated Replay Track */}
        <div className="mt-5 px-2">
          <div className="relative mb-3 h-2 w-full rounded-full bg-rp-bg border border-rp-border">
            <motion.div
              animate={{ width: `${replayProgressPct}%` }}
              transition={{ duration: 0.45, ease: RP_EASE }}
              className="rp-track-fill h-full rounded-full"
            />
            <motion.div
              animate={{ left: `${Math.min(97, Math.max(3, replayProgressPct))}%` }}
              transition={{ duration: 0.45, ease: RP_EASE }}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-rp-primary bg-white text-rp-primary shadow-sm">
                <TrainFront className="h-3.5 w-3.5" />
              </span>
            </motion.div>
          </div>
        </div>

        <div className="mt-2">
          <input
            type="range"
            min={0}
            max={REPLAY_STEPS.length - 1}
            value={replayIdx}
            onChange={(e) => {
              setIsPlaying(false);
              setReplayIdx(Number(e.target.value));
            }}
            className="w-full accent-rp-primary"
          />
          <div className="mt-1 flex justify-between text-[11px] text-rp-muted">
            {REPLAY_STEPS.map((s, idx) => (
              <span
                key={s.station}
                className={idx === replayIdx ? 'font-bold text-rp-primary' : ''}
              >
                {s.station.split('(')[1]?.replace(')', '')}
              </span>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={replayIdx}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: RP_EASE }}
            className="mt-4 grid gap-4 rounded-lg border border-rp-border bg-rp-bg/60 p-4 sm:grid-cols-4"
          >
            <div>
              <p className="text-[11px] uppercase text-rp-muted">Observation Point</p>
              <p className="mt-1 text-sm font-semibold text-rp-text">
                {REPLAY_STEPS[replayIdx].station}
              </p>
              <p className="text-xs text-rp-muted">
                Time: {REPLAY_STEPS[replayIdx].obsTime}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase text-rp-muted">Observed Delay</p>
              <p className="mt-1 text-sm font-semibold text-rp-text tabular-nums">
                +{REPLAY_STEPS[replayIdx].currentDelay} min
              </p>
              <p className="text-xs text-rp-muted">
                Baseline ETA: {REPLAY_STEPS[replayIdx].baselineEta}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase text-rp-muted">ML Dynamic ETA</p>
              <p className="mt-1 text-sm font-bold text-rp-primary tabular-nums">
                {REPLAY_STEPS[replayIdx].mlEta}
              </p>
              <p className="text-xs text-rp-muted">
                Range: {REPLAY_STEPS[replayIdx].range}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase text-rp-muted">Replay Note</p>
              <p className="mt-1 text-xs leading-relaxed text-rp-text">
                {REPLAY_STEPS[replayIdx].note}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </section>
    </div>
  );
}
