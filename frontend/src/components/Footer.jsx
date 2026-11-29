export default function Footer({ portalName = 'Passenger Information Portal' }) {
  return (
    <footer className="mt-auto border-t border-rp-border bg-rp-card px-4 py-4 text-xs text-rp-muted sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
        <p>
          <span className="font-semibold text-rp-primary">RailPulse</span> — Dynamic Railway ETA Prediction System ({portalName})
        </p>
        <p>Official Transit Information Interface &middot; Mock Telemetry Mode</p>
      </div>
    </footer>
  );
}
