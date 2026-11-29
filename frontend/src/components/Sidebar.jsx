import { NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { TrainFront, X } from 'lucide-react';
import { RP_EASE, RP_SPRING_SNAPPY } from './motion/MotionPrimitives';

export default function Sidebar({
  items = [],
  portalTitle = 'Passenger Portal',
  portalSubtitle = 'Main Navigation',
  statusLabel = 'Passenger Services Online',
  isOpen = false,
  onClose,
}) {
  const location = useLocation();

  const renderNavContent = (variant) => (
    <div className="flex h-full flex-col bg-rp-card">
      {/* Header aligned with Navbar height (h-15) */}
      <div className="flex h-15 shrink-0 items-center justify-between border-b border-rp-border px-4">
        <div className="flex items-center gap-2.5">
          <motion.div
            whileHover={{ rotate: [-3, 3, 0] }}
            transition={{ duration: 0.4 }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rp-primary text-white"
          >
            <TrainFront className="h-5 w-5" />
          </motion.div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-rp-text">
              RailPulse
            </p>
            <p className="truncate text-[11px] font-medium text-rp-secondary">
              {portalTitle}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded p-1 text-rp-muted hover:bg-rp-bg hover:text-rp-text lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Live Status Pill */}
      <div className="px-3 pt-3">
        <div className="flex items-center gap-2 rounded-md border border-rp-border bg-rp-bg px-3 py-1.5 text-xs font-medium text-rp-text">
          <motion.span
            animate={{ scale: [1, 1.35, 1], opacity: [0.8, 1, 0.8] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="h-2 w-2 shrink-0 rounded-full bg-rp-primary"
          />
          <span className="truncate">{statusLabel}</span>
        </div>
      </div>

      {/* Section Label */}
      <div className="px-4 pt-4 pb-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
          {portalSubtitle}
        </p>
      </div>

      {/* Navigation Links */}
      <nav
        className="flex-1 space-y-1 overflow-y-auto px-3 py-1"
        aria-label={portalTitle}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const prefixActive =
            item.matchPrefix && location.pathname.startsWith(item.matchPrefix);

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) => {
                const active = isActive || prefixActive;
                return `relative flex items-center justify-between gap-2 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'text-white'
                    : 'text-rp-text hover:bg-rp-bg hover:text-rp-primary'
                }`;
              }}
            >
              {({ isActive }) => {
                const active = isActive || prefixActive;
                return (
                  <>
                    {active && (
                      <motion.span
                        layoutId={`sidebarActivePill-${variant}`}
                        transition={RP_SPRING_SNAPPY}
                        className="absolute inset-0 rounded-md bg-rp-primary shadow-xs"
                      />
                    )}
                    <span className="relative z-10 flex min-w-0 items-center gap-3">
                      {Icon && <Icon className="h-4 w-4 shrink-0" />}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && (
                      <span
                        className={`relative z-10 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-emerald-50 text-rp-primary'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                );
              }}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Feed Status */}
      <div className="mt-auto border-t border-rp-border p-3">
        <div className="rounded-md border border-rp-border bg-rp-bg p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-rp-text">ETA Telemetry</span>
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-rp-primary">
              Active
            </span>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-rp-muted">
            <motion.span
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              className="h-1.5 w-1.5 rounded-full bg-rp-secondary"
            />
            Corridor Feed Synchronized
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-rp-border bg-rp-card lg:block">
        {renderNavContent('desktop')}
      </aside>

      {/* Animated Mobile Drawer */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-slate-900/40"
              onClick={onClose}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.25, ease: RP_EASE }}
              className="relative z-10 h-full w-64 max-w-[80vw] border-r border-rp-border bg-rp-card shadow-xl"
            >
              {renderNavContent('mobile')}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
