import { motion } from 'framer-motion';
import LoadingSpinner from './LoadingSpinner';
import EmptyState from './EmptyState';
import { RP_EASE } from './motion/MotionPrimitives';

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
              <motion.tr
                key={row[keyField] ?? idx}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.035, 0.28), ease: RP_EASE }}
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
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
