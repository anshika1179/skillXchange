const defaultSettings = require('../config/settings');
const Discount = require('../models/Discount');

function priceForSkill(skill, teacher, discount = null, settings = defaultSettings) {
  const basePrice = skill.basePrice;
  const isNewTeacher = Boolean(teacher && teacher.ratingCount === 0);
  const boostPercent = isNewTeacher ? settings.newTeacherBoostPercent : 0;
  const boostAmount = isNewTeacher ? Math.round((basePrice * boostPercent) / 100) : 0;
  const afterBoost = basePrice - boostAmount;

  const discountPercent = discount ? discount.percent : 0;
  const discountAmount = discountPercent > 0 ? Math.round((afterBoost * discountPercent) / 100) : 0;
  const effectivePrice = Math.max(0, afterBoost - discountAmount);

  return {
    basePrice,
    boostPercent,
    boostAmount,
    discountPercent,
    discountAmount,
    effectivePrice,
    isNewTeacher,
  };
}

async function issueDiscountForRating({ userId, ratingId, score, settings = defaultSettings }) {
  const percent = settings.discountByScore[score] ?? 2;
  const expiresAt = new Date(Date.now() + settings.discountValidDays * 24 * 60 * 60 * 1000);

  return Discount.create({
    user: userId,
    fromRating: ratingId,
    percent,
    status: 'active',
    expiresAt,
  });
}

async function bestActiveDiscount(userId) {
  const now = new Date();
  return Discount.findOne({
    user: userId,
    status: 'active',
    expiresAt: { $gt: now },
  })
    .sort({ percent: -1, createdAt: -1 })
    .lean();
}

async function quote({ skill, teacher, learner, settings = defaultSettings }) {
  const discount = learner ? await bestActiveDiscount(learner._id || learner) : null;
  const breakdown = priceForSkill(skill, teacher, discount, settings);
  return {
    ...breakdown,
    discountId: discount ? discount._id : null,
  };
}

module.exports = {
  priceForSkill,
  issueDiscountForRating,
  bestActiveDiscount,
  quote,
};
