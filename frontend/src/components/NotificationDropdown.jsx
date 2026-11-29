import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CheckCheck } from 'lucide-react';
import { RP_SPRING_SNAPPY } from './motion/MotionPrimitives';

export default function NotificationDropdown({
  notifications = [],
  onMarkAllRead,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const severityDot = (severity) => {
    if (severity === 'danger') return 'bg-rp-danger';
    if (severity === 'warning') return 'bg-rp-warning';
    return 'bg-rp-secondary';
  };

  return (
    <div className="relative" ref={containerRef}>
      <motion.button
        type="button"
        whileTap={{ scale: 0.94 }}
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle notifications"
        className="relative flex h-9 w-9 items-center justify-center rounded-md border border-rp-border bg-rp-card text-rp-text transition-colors hover:bg-rp-bg"
      >
        <Bell className="h-4 w-4" />
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.span
              key={unreadCount}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={RP_SPRING_SNAPPY}
              className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rp-danger px-1 text-[10px] font-semibold text-white"
            >
              {unreadCount}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 z-40 mt-2 w-80 origin-top-right overflow-hidden rounded-lg border border-rp-border bg-rp-card shadow-lg sm:w-96"
          >
            <div className="flex items-center justify-between border-b border-rp-border bg-rp-bg px-4 py-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-rp-text">
                Railway Alerts ({unreadCount} unread)
              </span>
              {unreadCount > 0 && onMarkAllRead && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 text-xs font-medium text-rp-primary hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-80 divide-y divide-rp-border overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-rp-muted">
                  No active notifications.
                </p>
              ) : (
                notifications.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.03, duration: 0.2 }}
                    className={`px-4 py-3 transition-colors hover:bg-rp-bg/60 ${
                      !item.read ? 'bg-emerald-50/35' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${severityDot(item.severity)}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-semibold text-rp-text">
                            {item.title}
                          </p>
                          <span className="shrink-0 text-[11px] text-rp-muted">
                            {item.timestamp}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-rp-muted">
                          {item.message}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
