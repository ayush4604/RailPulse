import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function ErrorMessage({
  title = 'Unable to load data',
  message = 'An unexpected error occurred while fetching railway information.',
  onRetry,
}) {
  return (
    <div
      className="flex flex-col items-start justify-between gap-4 rounded-lg border border-red-200 bg-red-50/70 p-4 sm:flex-row sm:items-center"
      role="alert"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rp-danger" />
        <div>
          <h4 className="text-sm font-semibold text-red-900">{title}</h4>
          <p className="mt-0.5 text-sm text-red-800">{message}</p>
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-800 transition-colors hover:bg-red-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
