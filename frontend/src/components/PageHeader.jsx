export default function PageHeader({ title, subtitle, actions, breadcrumb }) {
  return (
    <div className="mb-6 flex flex-col gap-3 border-b border-rp-border pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        {breadcrumb && (
          <p className="mb-1 text-xs font-medium uppercase tracking-wider text-rp-secondary">
            {breadcrumb}
          </p>
        )}
        <h1 className="text-xl font-semibold tracking-tight text-rp-text sm:text-2xl">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-rp-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
