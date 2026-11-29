import { Search, X } from 'lucide-react';

export default function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search by train number, name, or station...',
  className = '',
}) {
  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (onSubmit) onSubmit(value);
  };

  return (
    <form onSubmit={handleFormSubmit} className={`relative w-full ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-rp-muted" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-rp-border bg-rp-card py-2 pl-9 pr-9 text-sm text-rp-text placeholder:text-rp-muted/70 focus:border-rp-primary focus:outline-none focus:ring-2 focus:ring-rp-primary/15"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-rp-muted hover:bg-rp-bg hover:text-rp-text"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </form>
  );
}
