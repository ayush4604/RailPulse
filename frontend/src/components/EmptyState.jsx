import { Inbox } from 'lucide-react';

export default function EmptyState({
  title = 'No records found',
  description = 'Try adjusting your search criteria or filters.',
  icon: Icon = Inbox,
  action,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-rp-border bg-rp-card px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rp-bg text-rp-muted">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-rp-text">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-rp-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
