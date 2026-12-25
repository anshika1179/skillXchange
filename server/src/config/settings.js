const Settings = require('../models/Settings');

function numberFromEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

const defaults = {
  commissionRate: numberFromEnv('COMMISSION_RATE', 10),
  newTeacherBoostPercent: numberFromEnv('NEW_TEACHER_BOOST_PERCENT', 20),
  discountValidDays: numberFromEnv('DISCOUNT_VALID_DAYS', 30),
  discountByScore: { 5: 5, 4: 4, 3: 3, 2: 2, 1: 2 },
  platformFeePercent: numberFromEnv('PLATFORM_FEE_PERCENT', 100),
  subscriptionPrice: numberFromEnv('SUBSCRIPTION_PRICE_PAISE', 9900),
  subscriptionDiscountPercent: numberFromEnv('SUBSCRIPTION_DISCOUNT_PERCENT', 10),
};

async function loadSettings() {
  let doc = await Settings.findOne({ key: 'global' }).lean();
  if (!doc) {
    try {
      const created = await Settings.create({ key: 'global', ...defaults });
      doc = created.toObject();
    } catch (err) {
      if (err.code === 11000) {
        doc = await Settings.findOne({ key: 'global' }).lean();
      } else {
        throw err;
      }
    }
  }
  return {
    commissionRate: doc.commissionRate,
    newTeacherBoostPercent: doc.newTeacherBoostPercent,
    discountValidDays: doc.discountValidDays,
    discountByScore: doc.discountByScore,
    platformFeePercent: doc.platformFeePercent,
    subscriptionPrice: defaults.subscriptionPrice,
    subscriptionDiscountPercent: defaults.subscriptionDiscountPercent,
  };
}

module.exports = {
  ...defaults,
  loadSettings,
};
