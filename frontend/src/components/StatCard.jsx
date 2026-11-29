import { motion } from 'framer-motion';
import { AnimatedCounter, RP_SPRING_GENTLE } from './motion/MotionPrimitives';

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendType = 'neutral',
}) {
  const trendColor =
    trendType === 'positive'
      ? 'text-rp-primary bg-emerald-50'
      : trendType === 'warning'
        ? 'text-amber-800 bg-amber-50'
        : trendType === 'danger'
          ? 'text-red-700 bg-red-50'
          : 'text-rp-muted bg-rp-bg';

  return (
    <motion.div
      whileHover={{ y: -3, boxShadow: '0 8px 20px rgba(38, 50, 56, 0.08)' }}
      transition={RP_SPRING_GENTLE}
      className="rounded-lg border border-rp-border bg-rp-card p-5 shadow-xs transition-colors hover:border-rp-secondary"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-rp-muted">
            {title}
          </p>
          <p className="mt-2 text-2xl font-semibold text-rp-text tabular-nums">
            <AnimatedCounter value={value} />
          </p>
        </div>
        {Icon && (
          <motion.div
            whileHover={{ rotate: 6, scale: 1.05 }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-rp-border bg-rp-bg text-rp-primary"
          >
            <Icon className="h-5 w-5" />
          </motion.div>
        )}
      </div>

      {(subtitle || trend) && (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-rp-border pt-3 text-xs">
          <span className="text-rp-muted">{subtitle}</span>
          {trend && (
            <span className={`rounded px-1.5 py-0.5 font-medium ${trendColor}`}>
              {trend}
            </span>
          )}
        </div>
      )}
    </motion.div>
  );
}
