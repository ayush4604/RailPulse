const STATUS_CONFIG = {
  on_time: {
    label: 'On Time',
    classes: 'bg-emerald-50 text-rp-primary border-emerald-200',
    dot: 'bg-rp-primary',
  },
  arrived: {
    label: 'Arrived',
    classes: 'bg-teal-50 text-rp-secondary border-teal-200',
    dot: 'bg-rp-secondary',
  },
  boarding: {
    label: 'Boarding',
    classes: 'bg-sky-50 text-sky-700 border-sky-200',
    dot: 'bg-sky-600',
  },
  delayed: {
    label: 'Delayed',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-rp-warning',
  },
  critical_delay: {
    label: 'Major Delay',
    classes: 'bg-red-50 text-red-800 border-red-200',
    dot: 'bg-rp-danger',
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'bg-slate-100 text-slate-700 border-slate-300',
    dot: 'bg-slate-500',
  },
};

export default function StatusBadge({ status = 'on_time', label, className = '' }) {
  const config = STATUS_CONFIG[status] || {
    label: label || status,
    classes: 'bg-slate-100 text-rp-text border-rp-border',
    dot: 'bg-rp-muted',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${config.classes} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {label || config.label}
    </span>
  );
}
