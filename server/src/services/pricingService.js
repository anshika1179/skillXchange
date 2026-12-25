const defaultSettings = require('../config/settings');
const Discount = require('../models/Discount');
const Subscription = require('../models/Subscription');

function isSubscriptionActive(subscription) {
  return Boolean(
    subscription &&
      subscription.status === 'active' &&
      subscription.expiresAt &&
      new Date(subscription.expiresAt).getTime() > Date.now()
  );
}

function priceForSkill(skill, teacher, discount = null, settings = defaultSettings, subscription = null) {
  const basePrice = skill.basePrice;
  const isNewTeacher = Boolean(teacher && teacher.ratingCount === 0);
  const boostPercent = isNewTeacher ? settings.newTeacherBoostPercent : 0;
  const boostAmount = isNewTeacher ? Math.round((basePrice * boostPercent) / 100) : 0;
  const afterBoost = basePrice - boostAmount;

  const ratingDiscountPercent = discount ? discount.percent : 0;
  const passDiscountPercent = isSubscriptionActive(subscription)
    ? (settings.subscriptionDiscountPercent ?? 10)
    : 0;

  // Never stack rating discount and monthly pass discount: apply ONLY the higher one.
  let discountPercent = 0;
  let discountSource = null;
  if (passDiscountPercent >= ratingDiscountPercent && passDiscountPercent > 0) {
    discountPercent = passDiscountPercent;
    discountSource = 'subscription';
  } else if (ratingDiscountPercent > 0) {
    discountPercent = ratingDiscountPercent;
    discountSource = 'rating';
  }

  const discountAmount = discountPercent > 0 ? Math.round((afterBoost * discountPercent) / 100) : 0;
  const effectivePrice = Math.max(0, afterBoost - discountAmount);

  return {
    basePrice,
    boostPercent,
    boostAmount,
    discountPercent,
    discountAmount,
    discountSource,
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

async function activeSubscriptionForUser(userId) {
  const now = new Date();
  await Subscription.updateMany(
    { user: userId, status: 'active', expiresAt: { $lte: now } },
    { $set: { status: 'expired' } }
  );
  return Subscription.findOne({
    user: userId,
    status: 'active',
    expiresAt: { $gt: now },
  }).lean();
}

async function quote({ skill, teacher, learner, settings = defaultSettings }) {
  const learnerId = learner ? (learner._id || learner) : null;
  const [discount, subscription] = learnerId
    ? await Promise.all([bestActiveDiscount(learnerId), activeSubscriptionForUser(learnerId)])
    : [null, null];

  const breakdown = priceForSkill(skill, teacher, discount, settings, subscription);
  // Only consume a rating discount when rating discount actually won.
  const discountId = breakdown.discountSource === 'rating' && discount ? discount._id : null;
  return {
    ...breakdown,
    discountId,
  };
}

module.exports = {
  priceForSkill,
  issueDiscountForRating,
  bestActiveDiscount,
  activeSubscriptionForUser,
  quote,
};
