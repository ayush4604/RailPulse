import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Armchair } from 'lucide-react';
import { RP_SPRING_SNAPPY } from './motion/MotionPrimitives';

const BAYS = [
  {
    bay: 1,
    seats: [
      { num: 1, type: 'LB', status: 'occupied' },
      { num: 2, type: 'MB', status: 'vacant' },
      { num: 3, type: 'UB', status: 'occupied' },
      { num: 4, type: 'LB', status: 'occupied' },
      { num: 5, type: 'MB', status: 'occupied' },
      { num: 6, type: 'UB', status: 'vacant' },
      { num: 7, type: 'SL', status: 'occupied' },
      { num: 8, type: 'SU', status: 'occupied' },
    ],
  },
  {
    bay: 2,
    seats: [
      { num: 9, type: 'LB', status: 'occupied' },
      { num: 10, type: 'MB', status: 'occupied' },
      { num: 11, type: 'UB', status: 'occupied' },
      { num: 12, type: 'LB', status: 'occupied' },
      { num: 13, type: 'MB', status: 'occupied' },
      { num: 14, type: 'UB', status: 'occupied' },
      { num: 15, type: 'SL', status: 'occupied' },
      { num: 16, type: 'SU', status: 'occupied' },
    ],
  },
  {
    bay: 3,
    seats: [
      { num: 17, type: 'LB', status: 'occupied' },
      { num: 18, type: 'MB', status: 'occupied' },
      { num: 19, type: 'UB', status: 'occupied' },
      { num: 20, type: 'LB', status: 'occupied' },
      { num: 21, type: 'MB', status: 'occupied' },
      { num: 22, type: 'UB', status: 'occupied' },
      { num: 23, type: 'SL', status: 'occupied' },
      { num: 24, type: 'SL', status: 'yours' },
    ],
  },
  {
    bay: 4,
    seats: [
      { num: 25, type: 'LB', status: 'occupied' },
      { num: 26, type: 'MB', status: 'occupied' },
      { num: 27, type: 'UB', status: 'vacant' },
      { num: 28, type: 'LB', status: 'occupied' },
      { num: 29, type: 'MB', status: 'occupied' },
      { num: 30, type: 'UB', status: 'occupied' },
      { num: 31, type: 'SL', status: 'occupied' },
      { num: 32, type: 'SU', status: 'vacant' },
    ],
  },
];

export default function CoachSeatMapModal({ isOpen, coach, onClose }) {
  const [selectedSeat, setSelectedSeat] = useState(null);

  const getSeatClasses = (status, isSelected) => {
    if (status === 'yours') {
      return 'border-rp-primary bg-rp-primary text-white font-bold';
    }
    if (status === 'vacant') {
      return isSelected
        ? 'border-rp-secondary bg-emerald-100 text-rp-primary font-semibold ring-2 ring-rp-secondary/40'
        : 'border-emerald-300 bg-emerald-50 text-rp-primary font-semibold hover:bg-emerald-100 cursor-pointer';
    }
    return 'border-rp-border bg-rp-bg text-rp-muted cursor-default';
  };

  return (
    <AnimatePresence>
      {isOpen && coach && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            transition={RP_SPRING_SNAPPY}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-rp-border bg-rp-card shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-rp-border px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rp-primary text-white">
                  <Armchair className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-rp-text">
                    Coach {coach.id} ({coach.classType}) — Seat Layout & Live Availability
                  </h3>
                  <p className="text-xs text-rp-muted">{coach.note}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close coach layout"
                className="rounded p-1 text-rp-muted hover:bg-rp-bg hover:text-rp-text"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {/* Legend */}
              <div className="flex flex-wrap items-center gap-4 rounded-lg border border-rp-border bg-rp-bg px-4 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-rp-primary" /> Your Seat (24)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-emerald-400 bg-emerald-50" />{' '}
                  Vacant Berth (Surat &rarr; Mumbai)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-rp-border bg-rp-bg" />{' '}
                  Occupied
                </span>
              </div>

              {/* Bay Grid */}
              <div className="grid gap-3 sm:grid-cols-2">
                {BAYS.map((bay, bayIdx) => (
                  <motion.div
                    key={bay.bay}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: bayIdx * 0.05, duration: 0.25 }}
                    className="rounded-lg border border-rp-border bg-rp-card p-3"
                  >
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-rp-muted">
                      Bay {bay.bay}
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {bay.seats.map((seat) => (
                        <motion.button
                          key={seat.num}
                          type="button"
                          disabled={seat.status === 'occupied'}
                          whileTap={seat.status === 'vacant' ? { scale: 0.92 } : undefined}
                          whileHover={seat.status === 'vacant' ? { y: -2 } : undefined}
                          onClick={() =>
                            seat.status === 'vacant' && setSelectedSeat(seat)
                          }
                          className={`flex flex-col items-center rounded border py-2 text-xs transition-colors ${getSeatClasses(
                            seat.status,
                            selectedSeat?.num === seat.num
                          )}`}
                        >
                          <span className="tabular-nums">{seat.num}</span>
                          <span className="text-[10px] opacity-80">{seat.type}</span>
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>
                ))}
              </div>

              <AnimatePresence>
                {selectedSeat && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-rp-text">
                      <strong>
                        Berth #{selectedSeat.num} ({selectedSeat.type})
                      </strong>{' '}
                      in Coach {coach.id} is currently <strong>Vacant</strong> for the Surat
                      (ST) &rarr; Mumbai Central (MMCT) leg. Contact Coach TTE for upgrade.
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="flex justify-end border-t border-rp-border bg-rp-bg/50 px-5 py-3">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={onClose}
                className="rounded-md bg-rp-primary px-4 py-2 text-xs font-semibold text-white hover:bg-rp-primary-dark"
              >
                Done
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
