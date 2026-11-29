import { X, AlertTriangle } from 'lucide-react';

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
  if (!isOpen) return null;

  const confirmClasses =
    variant === 'danger'
      ? 'bg-rp-danger text-white hover:bg-red-700'
      : 'bg-rp-primary text-white hover:bg-rp-primary-dark';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="w-full max-w-md rounded-lg border border-rp-border bg-rp-card shadow-lg">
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
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-rp-border bg-rp-card px-3.5 py-2 text-xs font-medium text-rp-text transition-colors hover:bg-rp-bg"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${confirmClasses}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
