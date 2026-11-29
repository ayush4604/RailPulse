import { motion } from 'framer-motion';

const STATUS_CONFIG = {
  on_time: {
    label: 'On Time',
    classes: 'bg-emerald-50 text-rp-primary border-emerald-200',
    dot: 'bg-rp-primary',
    pulse: true,
  },
  arrived: {
    label: 'Arrived',
    classes: 'bg-teal-50 text-rp-secondary border-teal-200',
    dot: 'bg-rp-secondary',
    pulse: false,
  },
  boarding: {
    label: 'Boarding',
    classes: 'bg-sky-50 text-sky-700 border-sky-200',
    dot: 'bg-sky-600',
    pulse: true,
  },
  delayed: {
    label: 'Delayed',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-rp-warning',
    pulse: true,
  },
  critical_delay: {
    label: 'Major Delay',
    classes: 'bg-red-50 text-red-800 border-red-200',
    dot: 'bg-rp-danger',
    pulse: true,
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'bg-slate-100 text-slate-700 border-slate-300',
    dot: 'bg-slate-500',
    pulse: false,
  },
};

export default function StatusBadge({ status = 'on_time', label, className = '' }) {
  const config = STATUS_CONFIG[status] || {
    label: label || status,
    classes: 'bg-slate-100 text-rp-text border-rp-border',
    dot: 'bg-rp-muted',
    pulse: false,
  };

  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${config.classes} ${className}`}
    >
      <span className="relative flex h-2 w-2 items-center justify-center">
        {config.pulse && (
          <motion.span
            animate={{ scale: [1, 1.9, 1], opacity: [0.65, 0, 0.65] }}
            transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            className={`absolute inset-0 rounded-full ${config.dot}`}
          />
        )}
        <span className={`relative h-1.5 w-1.5 rounded-full ${config.dot}`} />
      </span>
      {label || config.label}
    </motion.span>
  );
}
