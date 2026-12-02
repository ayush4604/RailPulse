import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin } from 'lucide-react';
import { railService } from '../services/railService';
import { RP_EASE } from './motion/MotionPrimitives';

/**
 * Station input with live autocomplete suggestions across all 4,735 Indian stations.
 */
export default function StationAutocomplete({
  value,
  onChange,
  onSelectSuggestion,
  placeholder = 'Type station name or code (e.g. Indore, NDLS)...',
  iconColorClass = 'text-rp-primary',
  inputClassName = 'w-full rounded-md border border-rp-border bg-rp-bg/50 py-2 pl-9 pr-3 text-sm text-rp-text focus:border-rp-primary focus:bg-white focus:outline-none',
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!focused) return undefined;
    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setOpen(false);
      return undefined;
    }

    const cleanQuery = trimmed.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const timer = setTimeout(async () => {
      try {
        const list = await railService.suggestStations(cleanQuery || trimmed);
        setSuggestions(list);
        setOpen(list.length > 0);
      } catch {
        setSuggestions([]);
        setOpen(false);
      }
    }, 160);

    return () => clearTimeout(timer);
  }, [value, focused]);

  const handlePick = (item) => {
    onChange(item.label);
    setOpen(false);
    setFocused(false);
    if (onSelectSuggestion) {
      onSelectSuggestion(item);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <MapPin
        className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${iconColorClass}`}
      />
      <input
        type="text"
        value={value}
        onFocus={() => setFocused(true)}
        onChange={(e) => {
          setFocused(true);
          onChange(e.target.value);
        }}
        placeholder={placeholder}
        autoComplete="off"
        className={inputClassName}
      />

      <AnimatePresence>
        {open && suggestions.length > 0 && (
          <motion.ul
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14, ease: RP_EASE }}
            role="listbox"
            className="absolute right-0 left-0 z-40 mt-1 max-h-56 overflow-y-auto rounded-lg border border-rp-border bg-rp-card py-1 shadow-lg"
          >
            {suggestions.map((item) => (
              <li key={item.code}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handlePick(item);
                  }}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-emerald-50/70"
                >
                  <span className="truncate font-medium text-rp-text">
                    {item.name}
                  </span>
                  <span className="shrink-0 rounded bg-rp-bg px-1.5 py-0.5 text-[10px] font-semibold text-rp-primary">
                    {item.code} &middot; {item.zone}
                  </span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
