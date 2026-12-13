import { formatINR } from '../../utils/money';

export default function PriceBreakdown({
  basePrice = 0,
  boostAmount = 0,
  discountAmount = 0,
  discountPercent = 0,
  total,
}) {
  const finalTotal = total ?? Math.max(0, basePrice - boostAmount - discountAmount);

  return (
    <div className="space-y-2 border-t border-charcoal/15 pt-3 text-sm">
      <div className="flex justify-between text-charcoal/80">
        <span>Base price</span>
        <span>{formatINR(basePrice)}</span>
      </div>

      {boostAmount > 0 && (
        <div className="flex justify-between text-charcoal/80">
          <span>New teacher boost</span>
          <span>-{formatINR(boostAmount)}</span>
        </div>
      )}

      {discountAmount > 0 && (
        <div className="flex justify-between text-charcoal/80">
          <span>Learner discount{discountPercent ? ` (${discountPercent}%)` : ''}</span>
          <span>-{formatINR(discountAmount)}</span>
        </div>
      )}

      <div className="flex justify-between border-t border-charcoal/15 pt-2 font-semibold text-charcoal">
        <span>Total</span>
        <span>{formatINR(finalTotal)}</span>
      </div>
    </div>
  );
}
