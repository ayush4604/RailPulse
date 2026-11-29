import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({
  label = 'Loading railway data...',
  size = 'md',
  className = '',
}) {
  const sizeMap = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-9 w-9',
  };

  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 py-8 text-center ${className}`}
      role="status"
      aria-live="polite"
    >
      <Loader2 className={`animate-spin text-rp-primary ${sizeMap[size] || sizeMap.md}`} />
      {label && <p className="text-sm text-rp-muted">{label}</p>}
    </div>
  );
}
