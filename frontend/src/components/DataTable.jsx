import LoadingSpinner from './LoadingSpinner';
import EmptyState from './EmptyState';

export default function DataTable({
  columns = [],
  data = [],
  loading = false,
  emptyTitle = 'No matching records',
  emptyDescription = 'No railway entries match the current filters.',
  onRowClick,
  keyField = 'id',
}) {
  if (loading) {
    return (
      <div className="rounded-lg border border-rp-border bg-rp-card">
        <LoadingSpinner />
      </div>
    );
  }

  if (!data.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="overflow-hidden rounded-lg border border-rp-border bg-rp-card shadow-xs">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-rp-border text-left text-sm">
          <thead className="bg-rp-bg">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wider text-rp-muted ${col.headerClassName || ''}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-rp-border bg-rp-card">
            {data.map((row, idx) => (
              <tr
                key={row[keyField] ?? idx}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={
                  onRowClick
                    ? 'cursor-pointer transition-colors hover:bg-rp-bg/70'
                    : 'transition-colors hover:bg-rp-bg/40'
                }
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`whitespace-nowrap px-4 py-3 text-rp-text ${col.cellClassName || ''}`}
                  >
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
