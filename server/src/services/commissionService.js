const settings = require('../config/settings');

function splitPayment({ amount, teacher }) {
  const isUnrated = Boolean(teacher && teacher.ratingCount === 0);
  const commissionRate = isUnrated ? 0 : settings.commissionRate;
  // Round once on commissionAmount; teacherPayout is exact by subtraction so commissionAmount + teacherPayout === amount.
  const commissionAmount = Math.round((amount * commissionRate) / 100);
  const teacherPayout = amount - commissionAmount;

  return {
    commissionRate,
    commissionAmount,
    teacherPayout,
  };
}

module.exports = { splitPayment };
