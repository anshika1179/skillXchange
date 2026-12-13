import { formatDate } from '../../utils/format';

export default function RatingList({ items = [], ratingAvg = 0, ratingCount = 0 }) {
  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-charcoal">
        {ratingCount > 0
          ? `${Number(ratingAvg).toFixed(1)} average · ${ratingCount} rating${ratingCount === 1 ? '' : 's'}`
          : 'No ratings yet'}
      </p>

      {items.length > 0 && (
        <div className="space-y-3">
          {items.map((r) => (
            <div key={r._id} className="rounded-card border border-charcoal/15 bg-offwhite p-4">
              <div className="flex items-center justify-between text-xs text-charcoal/70">
                <span className="font-semibold text-charcoal">{r.learner?.name || 'Student'}</span>
                <span>{formatDate(r.createdAt)}</span>
              </div>
              <p className="mt-1 text-sm font-semibold text-accent">{'★'.repeat(r.score)}</p>
              {r.comment && <p className="mt-1 text-sm text-charcoal/80">{r.comment}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
