import { formatINR } from '../../utils/money';

export default function RevenueSummary({ revenue }) {
  if (!revenue) return null;

  const cards = [
    { label: 'Gross paid', value: formatINR(revenue.grossPaid) },
    { label: 'Commission total', value: formatINR(revenue.commissionTotal) },
    { label: 'Platform fee', value: formatINR(revenue.platformFeeTotal) },
    { label: 'Reserve', value: formatINR(revenue.reserveTotal) },
    { label: 'Teacher payouts', value: formatINR(revenue.payoutTotal) },
    { label: 'Refunds', value: formatINR(revenue.refundTotal) },
    { label: 'Sessions paid', value: String(revenue.sessionsPaid) },
    { label: 'Sessions refunded', value: String(revenue.sessionsRefunded) },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="rounded-card border border-charcoal/15 bg-offwhite p-4">
          <p className="text-xs text-charcoal/70">{c.label}</p>
          <p className="mt-1 text-xl font-semibold text-charcoal">{c.value}</p>
        </div>
      ))}
    </div>
  );
}
