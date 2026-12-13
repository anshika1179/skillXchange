const defaultSettings = require('../config/settings');

function splitPayment({ amount, teacher, settings = defaultSettings }) {
  const isUnrated = Boolean(teacher && teacher.ratingCount === 0);
  const commissionRate = isUnrated ? 0 : settings.commissionRate;
  // Round at most twice: once on commissionAmount, once on platformFeeAmount.
  // Reserve (commissionAmount - platformFeeAmount) is exact by subtraction.
  const commissionAmount = Math.round((amount * commissionRate) / 100);
  const platformFeePercent = settings.platformFeePercent ?? 100;
  const platformFeeAmount = Math.round((commissionAmount * platformFeePercent) / 100);
  const teacherPayout = amount - commissionAmount;

  return {
    commissionRate,
    commissionAmount,
    platformFeePercent,
    platformFeeAmount,
    teacherPayout,
  };
}

module.exports = { splitPayment };
