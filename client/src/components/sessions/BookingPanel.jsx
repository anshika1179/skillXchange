import Button from '../common/Button';
import { formatDateTime, formatDuration } from '../../utils/format';

export default function BookingPanel({ skill, teacher, price, selectedSlot, onConfirm, loading, error }) {
  const effectiveRupees = Math.round((price?.effectivePrice ?? skill?.basePrice ?? 0) / 100);
  const baseRupees = Math.round((price?.basePrice ?? skill?.basePrice ?? 0) / 100);
  const isBoosted = (price?.effectivePrice ?? 0) < (price?.basePrice ?? 0);

  return (
    <aside className="sticky top-6 space-y-4 rounded-card border border-charcoal/20 bg-offwhite p-5">
      <h2 className="text-base font-semibold text-charcoal">Booking summary</h2>

      <div className="space-y-1 text-sm text-charcoal/80">
        <p className="font-semibold text-charcoal">{skill?.name}</p>
        <p>Teacher: {teacher?.name}</p>
        <p>Duration: {formatDuration(skill?.durationMinutes)}</p>
        <p>
          Slot:{' '}
          {selectedSlot ? (
            <span className="font-semibold text-charcoal">{formatDateTime(selectedSlot.startAt)}</span>
          ) : (
            'Pick a date and time'
          )}
        </p>
      </div>

      <div className="border-t border-charcoal/15 pt-3">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-charcoal/70">Total</span>
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-semibold text-charcoal">₹{effectiveRupees}</span>
            {isBoosted && (
              <span className="text-xs text-charcoal/50 line-through">₹{baseRupees}</span>
            )}
          </div>
        </div>
      </div>

      {error && <p className="text-xs font-semibold text-charcoal">{error}</p>}

      <Button
        onClick={onConfirm}
        disabled={!selectedSlot}
        loading={loading}
        className="w-full"
      >
        Continue
      </Button>
    </aside>
  );
}
