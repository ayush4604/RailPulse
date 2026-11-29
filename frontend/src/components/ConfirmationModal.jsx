import { AnimatePresence, motion } from 'framer-motion';
import { X, AlertTriangle } from 'lucide-react';
import { RP_SPRING_SNAPPY } from './motion/MotionPrimitives';

export default function ConfirmationModal({
  isOpen,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  onConfirm,
  onCancel,
}) {
  const confirmClasses =
    variant === 'danger'
      ? 'bg-rp-danger text-white hover:bg-red-700'
      : 'bg-rp-primary text-white hover:bg-rp-primary-dark';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={RP_SPRING_SNAPPY}
            className="w-full max-w-md rounded-lg border border-rp-border bg-rp-card shadow-lg"
          >
            <div className="flex items-center justify-between border-b border-rp-border px-5 py-4">
              <div className="flex items-center gap-2.5">
                {variant === 'danger' && (
                  <AlertTriangle className="h-5 w-5 text-rp-danger" />
                )}
                <h3 id="modal-title" className="text-base font-semibold text-rp-text">
                  {title}
                </h3>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label="Close modal"
                className="rounded p-1 text-rp-muted hover:bg-rp-bg hover:text-rp-text"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="px-5 py-4">
              <p className="text-sm leading-relaxed text-rp-muted">{message}</p>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-rp-border bg-rp-bg/50 px-5 py-3">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={onCancel}
                className="rounded-md border border-rp-border bg-rp-card px-3.5 py-2 text-xs font-medium text-rp-text transition-colors hover:bg-rp-bg"
              >
                {cancelLabel}
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={onConfirm}
                className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${confirmClasses}`}
              >
                {confirmLabel}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
