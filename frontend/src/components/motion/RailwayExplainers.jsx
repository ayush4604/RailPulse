import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  TrainFront,
  Navigation,
  Clock,
  Building2,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  ArrowRight,
  Wifi,
} from 'lucide-react';
import { RP_EASE, RP_VIEWPORT, AnimatedCounter } from './MotionPrimitives';

/**
 * Animated horizontal rail track displaying train movement, headlight glow,
 * covered distance vs remaining corridor, and upcoming station cue.
 */
export function AnimatedTrainTrack({
  origin,
  destination,
  currentStation,
  nextStation,
  distanceCoveredKm = 0,
  totalDistanceKm = 100,
  speedKmph = 0,
}) {
  const rawPct = totalDistanceKm > 0 ? (distanceCoveredKm / totalDistanceKm) * 100 : 0;
  const percent = Math.min(100, Math.max(0, Math.round(rawPct)));
  const markerLeft = Math.min(95, Math.max(5, percent));

  return (
    <div className="mt-5 border-t border-rp-border pt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold uppercase tracking-wider text-rp-muted">
            Live Track Progress
          </span>
          {speedKmph > 0 && (
            <motion.span
              animate={{ opacity: [0.75, 1, 0.75] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-rp-primary"
            >
              Moving {speedKmph} km/h
            </motion.span>
          )}
        </div>
        <span className="font-semibold text-rp-primary tabular-nums">
          <AnimatedCounter value={`${percent}%`} /> Done ({distanceCoveredKm.toLocaleString()} of{' '}
          {totalDistanceKm.toLocaleString()} km)
        </span>
      </div>

      {/* Track Bed + Animated Fill + Locomotive */}
      <div className="relative my-5 px-1">
        {/* Background Rail Sleeper Track */}
        <div className="relative h-3 w-full overflow-hidden rounded-full border border-rp-border bg-rp-bg">
          {/* Animated approaching signal dashes on upcoming portion */}
          <motion.div
            animate={{ backgroundPositionX: ['0px', '-24px'] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, transparent, transparent 8px, #90A4AE 8px, #90A4AE 12px)',
            }}
          />

          {/* Covered Track Fill */}
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percent}%` }}
            transition={{ duration: 1.1, ease: RP_EASE }}
            className="rp-track-fill relative z-10 h-full rounded-full"
          />
        </div>

        {/* Start & End Station Dots */}
        <span
          title={origin?.name}
          className="absolute left-0 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 rounded-full border-2 border-rp-primary bg-white"
        />
        <span
          title={destination?.name}
          className="absolute right-0 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 rounded-full border-2 border-rp-muted bg-white"
        />

        {/* Animated Locomotive Marker + Headlight */}
        <motion.div
          initial={{ left: '5%' }}
          animate={{ left: `${markerLeft}%` }}
          transition={{ duration: 1.1, ease: RP_EASE }}
          className="absolute top-1/2 z-20 -translate-x-1/2 -translate-y-1/2"
        >
          {/* Headlight Beam Cone pointing forward */}
          <motion.div
            animate={{ opacity: [0.35, 0.7, 0.35], scaleX: [0.9, 1.15, 0.9] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute top-1/2 left-5 h-5 w-10 -translate-y-1/2 origin-left rounded-r-full bg-gradient-to-r from-amber-300/60 to-transparent"
          />

          {/* Pulsing GPS Halo */}
          <motion.span
            animate={{ scale: [1, 1.65, 1], opacity: [0.55, 0, 0.55] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 rounded-full bg-rp-primary/35"
          />

          {/* Train Icon with subtle rail suspension motion */}
          <motion.span
            animate={{ y: [0, -1.5, 0], x: [0, 1.5, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-rp-primary bg-white text-rp-primary shadow-md"
          >
            <TrainFront className="h-4 w-4" />
          </motion.span>
        </motion.div>
      </div>

      {/* Clear 3-Point Journey Legend */}
      <div className="grid grid-cols-3 gap-2 text-[11px]">
        <div>
          <p className="font-semibold text-rp-text">{origin?.name}</p>
          <p className="text-rp-muted">Started ({origin?.code})</p>
        </div>
        <div className="text-center">
          <p className="font-semibold text-rp-primary">Next: {nextStation}</p>
          <p className="truncate text-rp-muted">Now near {currentStation}</p>
        </div>
        <div className="text-right">
          <p className="font-semibold text-rp-text">{destination?.name}</p>
          <p className="text-rp-muted">Destination ({destination?.code})</p>
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive 4-card visual guide using looping mini animations so every
 * passenger immediately understands RailPulse's core capabilities.
 */
export function FeatureVisualExplainer({ cacheSaved = true }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={RP_VIEWPORT}
      transition={{ duration: 0.45, ease: RP_EASE }}
      className="rounded-xl border border-rp-border bg-rp-card p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rp-border pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-rp-primary">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-rp-text">
              See How Every Feature Works (Easy Visual Guide)
            </h2>
            <p className="text-xs text-rp-muted">
              Watch the mini demos below — tap any box to open that tool right away.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Live Train Position */}
        <Link
          to="/map"
          className="group flex flex-col justify-between rounded-lg border border-rp-border bg-rp-bg/50 p-4 transition-all hover:border-rp-primary hover:bg-white hover:shadow-sm"
        >
          <div>
            <div className="mb-3 flex h-16 items-center justify-center rounded-md border border-rp-border bg-white px-3">
              <div className="relative flex w-full items-center justify-between">
                <div className="h-1 w-full rounded-full bg-emerald-100" />
                <span className="absolute left-0 h-2.5 w-2.5 rounded-full bg-rp-secondary" />
                <span className="absolute right-0 h-2.5 w-2.5 rounded-full border-2 border-rp-muted bg-white" />
                <motion.div
                  animate={{ left: ['8%', '76%', '8%'] }}
                  transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute top-1/2 -translate-y-1/2"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-rp-primary bg-emerald-50 text-rp-primary shadow-xs">
                    <TrainFront className="h-3.5 w-3.5" />
                  </span>
                </motion.div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-rp-text group-hover:text-rp-primary">
              <Navigation className="h-3.5 w-3.5 text-rp-primary" />
              1. Watch Train Move Live
            </div>
            <p className="mt-1 text-xs leading-relaxed text-rp-muted">
              See which station the train just crossed and how far it is from you.
            </p>
          </div>
          <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-rp-primary">
            Open Live Map <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
          </span>
        </Link>

        {/* Card 2: Smart Arrival Time vs Old Guess */}
        <Link
          to="/trains/12952"
          className="group flex flex-col justify-between rounded-lg border border-rp-border bg-rp-bg/50 p-4 transition-all hover:border-rp-primary hover:bg-white hover:shadow-sm"
        >
          <div>
            <div className="mb-3 flex h-16 flex-col justify-center gap-1.5 rounded-md border border-rp-border bg-white px-3">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-rp-muted line-through">Old Guess: 08:46</span>
                <motion.span
                  animate={{ scale: [1, 1.06, 1] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="rounded bg-emerald-50 px-1.5 py-0.5 font-bold text-rp-primary"
                >
                  Covers -4m
                </motion.span>
              </div>
              <div className="relative h-2 w-full overflow-hidden rounded-full bg-rp-bg">
                <motion.div
                  animate={{ width: ['45%', '82%', '68%'] }}
                  transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                  className="h-full rounded-full bg-rp-primary"
                />
              </div>
              <p className="text-[10px] font-semibold text-rp-text">
                Smart Window: 08:37 – 08:47 AM
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-rp-text group-hover:text-rp-primary">
              <Clock className="h-3.5 w-3.5 text-rp-secondary" />
              2. True Arrival Time
            </div>
            <p className="mt-1 text-xs leading-relaxed text-rp-muted">
              Know if your train will catch up speed or slow down in rain/fog.
            </p>
          </div>
          <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-rp-primary">
            See Time & Seats <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
          </span>
        </Link>

        {/* Card 3: Platform Number Before Reaching */}
        <Link
          to="/stations"
          className="group flex flex-col justify-between rounded-lg border border-rp-border bg-rp-bg/50 p-4 transition-all hover:border-rp-primary hover:bg-white hover:shadow-sm"
        >
          <div>
            <div className="mb-3 flex h-16 items-center justify-between rounded-md border border-rp-border bg-white px-3">
              <div>
                <p className="text-[10px] uppercase text-rp-muted">Wait Here</p>
                <p className="text-sm font-bold text-rp-text">Platform 1</p>
              </div>
              <motion.div
                animate={{
                  backgroundColor: ['#ECFDF5', '#145A43', '#ECFDF5'],
                  color: ['#145A43', '#FFFFFF', '#145A43'],
                }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                className="rounded-md border border-emerald-200 px-2.5 py-1 text-[11px] font-bold"
              >
                PF Confirmed
              </motion.div>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-rp-text group-hover:text-rp-primary">
              <Building2 className="h-3.5 w-3.5 text-rp-primary" />
              3. Right Platform Number
            </div>
            <p className="mt-1 text-xs leading-relaxed text-rp-muted">
              Check which platform is free and where your coach stops.
            </p>
          </div>
          <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-rp-primary">
            Open Station Board <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
          </span>
        </Link>

        {/* Card 4: Free, No Login, Saved Offline */}
        <Link
          to="/alerts"
          className="group flex flex-col justify-between rounded-lg border border-rp-border bg-rp-bg/50 p-4 transition-all hover:border-rp-primary hover:bg-white hover:shadow-sm"
        >
          <div>
            <div className="mb-3 flex h-16 items-center justify-center gap-2 rounded-md border border-rp-border bg-white px-3">
              <motion.div
                animate={{ scale: [1, 1.12, 1] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-rp-primary"
              >
                <ShieldCheck className="h-5 w-5" />
              </motion.div>
              <div className="text-left">
                <p className="text-[11px] font-bold text-rp-text">No Login Needed</p>
                <p className="flex items-center gap-1 text-[10px] font-medium text-rp-secondary">
                  <Wifi className="h-3 w-3" />
                  {cacheSaved ? 'Offline Copy Ready' : 'Auto-Saves Offline'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-rp-text group-hover:text-rp-primary">
              <ShieldCheck className="h-3.5 w-3.5 text-rp-secondary" />
              4. Free & Works Offline
            </div>
            <p className="mt-1 text-xs leading-relaxed text-rp-muted">
              100% free tool with delay alerts. Works even in weak train signal.
            </p>
          </div>
          <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-rp-primary">
            See Delays & Help <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
          </span>
        </Link>
      </div>
    </motion.section>
  );
}

/**
 * Simple animated visual comparing Static Baseline guess vs Dynamic ML Arrival window
 * so passengers understand early/late explanations at a glance.
 */
export function DelayRecoveryVisual({
  scheduledArrival,
  baselineEta,
  predictedEta,
  etaRange,
  additionalDelayMinutes = 0,
}) {
  const isRecovering = additionalDelayMinutes < 0;
  const isAddingDelay = additionalDelayMinutes > 0;

  return (
    <div className="mt-4 rounded-lg border border-rp-border bg-rp-bg/60 p-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold text-rp-text">
            Visual Time Comparison: Old Guess vs. Smart Time
          </p>
          <p className="text-[11px] text-rp-muted">
            {isRecovering
              ? `Train has open green track ahead and can cover ~${Math.abs(additionalDelayMinutes)} minutes of delay.`
              : isAddingDelay
                ? `Weather or busy track ahead may add ~${additionalDelayMinutes} extra minutes.`
                : 'Train is keeping steady pace right along its timetable.'}
          </p>
        </div>

        <motion.span
          animate={{ scale: [1, 1.04, 1] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            isRecovering
              ? 'bg-emerald-100 text-rp-primary'
              : isAddingDelay
                ? 'bg-amber-100 text-amber-900'
                : 'bg-slate-200 text-rp-text'
          }`}
        >
          {isRecovering ? (
            <>
              <TrendingDown className="h-3.5 w-3.5" />
              Catching Up {Math.abs(additionalDelayMinutes)} mins
            </>
          ) : isAddingDelay ? (
            <>
              <TrendingUp className="h-3.5 w-3.5" />
              +{additionalDelayMinutes} mins Slowdown Ahead
            </>
          ) : (
            'Steady Speed Ahead'
          )}
        </motion.span>
      </div>

      {/* Animated Time Comparison Bar */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-md border border-rp-border bg-white px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase text-rp-muted">
            Timetable Time
          </p>
          <p className="mt-0.5 text-sm font-bold text-rp-text tabular-nums">
            {scheduledArrival}
          </p>
        </div>

        <div className="rounded-md border border-rp-border bg-white px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase text-rp-muted">
            Simple Delay Guess
          </p>
          <p className="mt-0.5 text-sm font-semibold text-rp-muted line-through tabular-nums">
            {baselineEta || scheduledArrival}
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0.7, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={RP_VIEWPORT}
          transition={{ duration: 0.35, ease: RP_EASE }}
          className="rounded-md border-2 border-rp-primary bg-emerald-50/70 px-3 py-2.5"
        >
          <p className="text-[10px] font-bold uppercase text-rp-primary">
            RailPulse Smart Arrival
          </p>
          <p className="mt-0.5 text-sm font-bold text-rp-primary tabular-nums">
            {predictedEta}{' '}
            <span className="text-[11px] font-medium text-rp-text">
              ({etaRange})
            </span>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
