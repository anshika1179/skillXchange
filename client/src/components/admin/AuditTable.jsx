import { formatDateTime } from '../../utils/format';

export default function AuditTable({ items = [] }) {
  if (items.length === 0) {
    return <p className="text-sm text-charcoal/70">No audit entries yet.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-card border border-charcoal/15 bg-offwhite">
      <table className="w-full text-left text-sm">
        <thead className="bg-charcoal text-offwhite">
          <tr>
            <th className="px-4 py-3 font-semibold">When</th>
            <th className="px-4 py-3 font-semibold">Who</th>
            <th className="px-4 py-3 font-semibold">Changes</th>
            <th className="px-4 py-3 font-semibold">IP</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-charcoal/10">
          {items.map((row) => (
            <tr key={row._id}>
              <td className="px-4 py-3 text-xs text-charcoal/70">{formatDateTime(row.createdAt)}</td>
              <td className="px-4 py-3 font-semibold text-charcoal">{row.actorName}</td>
              <td className="px-4 py-3 text-xs text-charcoal">
                {row.changes.map((c, idx) => (
                  <div key={idx}>
                    <span className="font-semibold">{c.field}</span>:{' '}
                    <span className="text-charcoal/60">{JSON.stringify(c.from)}</span> →{' '}
                    <span className="font-semibold">{JSON.stringify(c.to)}</span>
                  </div>
                ))}
              </td>
              <td className="px-4 py-3 text-xs text-charcoal/60">{row.ip || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
