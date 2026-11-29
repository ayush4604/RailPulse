import { motion } from 'framer-motion';
import { TrainFront } from 'lucide-react';

export default function LoadingSpinner({
  label = 'Loading railway data...',
  size = 'md',
  className = '',
}) {
  const trackWidth = size === 'sm' ? 'w-20' : size === 'lg' ? 'w-40' : 'w-28';

  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 py-8 text-center ${className}`}
      role="status"
      aria-live="polite"
    >
      <div className={`relative flex items-center ${trackWidth}`}>
        <div className="h-1 w-full rounded-full bg-rp-border" />
        <motion.div
          animate={{ x: ['-10%', '85%', '-10%'] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute left-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-rp-primary bg-white text-rp-primary shadow-xs"
        >
          <TrainFront className="h-3.5 w-3.5" />
        </motion.div>
      </div>
      {label && (
        <motion.p
          animate={{ opacity: [0.65, 1, 0.65] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          className="text-sm text-rp-muted"
        >
          {label}
        </motion.p>
      )}
    </div>
  );
}
