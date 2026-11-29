import { useEffect, useState } from 'react';
import { animate, motion } from 'framer-motion';

export const RP_EASE = [0.16, 1, 0.3, 1];
export const RP_SPRING_SNAPPY = { type: 'spring', stiffness: 420, damping: 32 };
export const RP_SPRING_GENTLE = { type: 'spring', stiffness: 260, damping: 24 };
export const RP_VIEWPORT = { once: true, amount: 0.12 };

const STAGGER_CONTAINER_VARIANTS = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.02,
    },
  },
};

const STAGGER_ITEM_VARIANTS = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: RP_EASE },
  },
};

/**
 * Wraps route views so each navigation enters smoothly without delaying mount.
 */
export function PageTransition({ children, pageKey, className = '' }) {
  return (
    <motion.div
      key={pageKey}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: RP_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Reveals below-the-fold sections smoothly when scrolled into the viewport.
 */
export function ScrollReveal({ children, className = '', delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={RP_VIEWPORT}
      transition={{ duration: 0.4, delay, ease: RP_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Coordinates staggered entrance animations across grids and lists.
 */
export function StaggerContainer({
  children,
  className = '',
  inView = false,
}) {
  return (
    <motion.div
      variants={STAGGER_CONTAINER_VARIANTS}
      initial="hidden"
      {...(inView
        ? { whileInView: 'visible', viewport: RP_VIEWPORT }
        : { animate: 'visible' })}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Child item inside a StaggerContainer that slides and fades into place.
 */
export function StaggerItem({ children, className = '' }) {
  return (
    <motion.div variants={STAGGER_ITEM_VARIANTS} className={className}>
      {children}
    </motion.div>
  );
}

/**
 * Animates numeric values (and numeric substrings like "96.4%" or "141") smoothly.
 */
export function AnimatedCounter({ value, duration = 0.85, className = '' }) {
  const raw = String(value ?? '');
  const match = raw.match(/^([^0-9.-]*)(-?\d+(?:\.\d+)?)(.*)$/);
  const targetNum = match ? parseFloat(match[2]) : null;
  const decimals = match?.[2]?.includes('.') ? match[2].split('.')[1].length : 0;

  const [display, setDisplay] = useState(() =>
    targetNum !== null ? targetNum : 0
  );

  useEffect(() => {
    if (targetNum === null) return undefined;
    const controls = animate(0, targetNum, {
      duration,
      ease: RP_EASE,
      onUpdate: (latest) => setDisplay(latest),
    });
    return () => controls.stop();
  }, [targetNum, duration]);

  if (!match) {
    return <span className={className}>{raw}</span>;
  }

  const formatted =
    decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString();

  return (
    <span className={className}>
      {match[1]}
      {formatted}
      {match[3]}
    </span>
  );
}

const SEGMENT_VARIANTS = {
  box: {
    container: 'inline-flex flex-wrap rounded-md border border-rp-border bg-rp-bg p-1',
    button: 'relative z-10 rounded px-3 py-1.5 text-xs font-medium transition-colors',
    activeText: 'text-rp-primary font-semibold',
    inactiveText: 'text-rp-muted hover:text-rp-text',
    pill: 'rounded bg-rp-card shadow-xs',
  },
  pill: {
    container: 'inline-flex flex-wrap items-center gap-1.5',
    button: 'relative z-10 rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
    activeText: 'text-white font-semibold',
    inactiveText: 'border border-rp-border bg-rp-bg text-rp-text hover:border-rp-primary',
    pill: 'rounded-full bg-rp-primary shadow-xs',
  },
};

/**
 * Reusable tab/filter button group with a gliding Framer Motion active background.
 */
export function SegmentedPillGroup({
  options = [],
  value,
  onChange,
  layoutId,
  variant = 'box',
  className = '',
}) {
  const styles = SEGMENT_VARIANTS[variant] || SEGMENT_VARIANTS.box;

  return (
    <div className={`${styles.container} ${className}`}>
      {options.map((option) => {
        const optValue = typeof option === 'string' ? option : option.value;
        const optLabel = typeof option === 'string' ? option : option.label;
        const isActive = optValue === value;

        return (
          <motion.button
            key={optValue}
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => onChange(optValue)}
            className={`${styles.button} ${
              isActive ? styles.activeText : styles.inactiveText
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={RP_SPRING_SNAPPY}
                className={`absolute inset-0 -z-10 ${styles.pill}`}
              />
            )}
            {optLabel}
          </motion.button>
        );
      })}
    </div>
  );
}
