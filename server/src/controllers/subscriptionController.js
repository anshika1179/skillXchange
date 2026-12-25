const Subscription = require('../models/Subscription');
const env = require('../config/env');
const { loadSettings } = require('../config/settings');
const razorpayClient = require('../services/razorpayClient');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');

function addOneCalendarMonth(date) {
  const result = new Date(date.getTime());
  const originalDay = result.getUTCDate();
  result.setUTCMonth(result.getUTCMonth() + 1);
  // Clamp month-end overflow (e.g. Jan 31 -> Feb 28/29)
  if (result.getUTCDate() < originalDay) {
    result.setUTCDate(0);
  }
  return result;
}

async function expireIfOverdue(userId) {
  const now = new Date();
  await Subscription.updateMany(
    {
      user: userId,
      status: 'active',
      expiresAt: { $lte: now },
    },
    { $set: { status: 'expired' } }
  );
}

function serializeSubscription(sub) {
  if (!sub) return null;
  return {
    id: sub._id.toString(),
    plan: sub.plan,
    price: sub.price,
    currency: sub.currency,
    status: sub.status,
    startedAt: sub.startedAt,
    expiresAt: sub.expiresAt,
  };
}

const createOrder = asyncHandler(async (req, res) => {
  await expireIfOverdue(req.user._id);

  const existingActive = await Subscription.findOne({
    user: req.user._id,
    status: 'active',
    expiresAt: { $gt: new Date() },
  }).lean();

  if (existingActive) {
    throw new ApiError(409, 'ALREADY_SUBSCRIBED', 'You already have an active monthly pass');
  }

  const settings = await loadSettings();
  const price = Number(settings.subscriptionPrice);
  const discountPercent = Number(settings.subscriptionDiscountPercent);

  if (!Number.isInteger(price) || price <= 0) {
    throw new ApiError(500, 'INVALID_CONFIG', 'Subscription price is not properly configured');
  }

  const order = await razorpayClient.createOrder({
    amount: price,
    receipt: `sx_sub_${req.user._id.toString().slice(-8)}_${Date.now()}`,
    notes: {
      userId: req.user._id.toString(),
      plan: 'monthly',
    },
  });

  const subscription = await Subscription.create({
    user: req.user._id,
    plan: 'monthly',
    price,
    currency: 'INR',
    status: 'pending',
    orderId: order.id,
  });

  res.status(201).json({
    orderId: order.id,
    amount: price,
    currency: 'INR',
    keyId: env.razorpayKeyId,
    plan: 'monthly',
    discountPercent,
    subscription: serializeSubscription(subscription),
  });
});

const verify = asyncHandler(async (req, res) => {
  const { orderId, paymentId, signature, amount, currency } = req.body || {};

  if (!orderId || !paymentId || !signature) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'orderId, paymentId, and signature are required');
  }

  const subscription = await Subscription.findOne({ orderId });
  if (!subscription) {
    throw new ApiError(404, 'NOT_FOUND', 'Subscription order not found');
  }

  if (subscription.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'FORBIDDEN', 'Only the owner can verify this subscription payment');
  }

  // Idempotent return if this exact payment was already verified
  if (subscription.status === 'active' && subscription.paymentId === paymentId) {
    const settings = await loadSettings();
    return res.status(200).json({
      subscription: serializeSubscription(subscription),
      discountPercent: settings.subscriptionDiscountPercent,
    });
  }

  if (subscription.status !== 'pending') {
    throw new ApiError(409, 'INVALID_STATE', `Subscription order is ${subscription.status} and cannot be verified`);
  }

  if (amount !== undefined && Number(amount) !== subscription.price) {
    throw new ApiError(422, 'AMOUNT_MISMATCH', 'Payment amount does not match the subscription order');
  }

  if (currency !== undefined && String(currency).toUpperCase() !== subscription.currency) {
    throw new ApiError(422, 'CURRENCY_MISMATCH', 'Payment currency does not match the subscription order');
  }

  const valid = razorpayClient.verifySignature({ orderId, paymentId, signature });
  if (!valid) {
    throw new ApiError(422, 'INVALID_SIGNATURE', 'Payment signature verification failed');
  }

  await expireIfOverdue(req.user._id);

  const otherActive = await Subscription.findOne({
    user: req.user._id,
    status: 'active',
    _id: { $ne: subscription._id },
    expiresAt: { $gt: new Date() },
  }).lean();

  if (otherActive) {
    throw new ApiError(409, 'ALREADY_SUBSCRIBED', 'You already have an active monthly pass');
  }

  const now = new Date();
  subscription.paymentId = paymentId;
  subscription.status = 'active';
  subscription.startedAt = now;
  subscription.expiresAt = addOneCalendarMonth(now);

  try {
    await subscription.save();
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'ALREADY_SUBSCRIBED', 'You already have an active monthly pass');
    }
    throw err;
  }

  const settings = await loadSettings();
  res.status(200).json({
    subscription: serializeSubscription(subscription),
    discountPercent: settings.subscriptionDiscountPercent,
  });
});

const getMySubscription = asyncHandler(async (req, res) => {
  await expireIfOverdue(req.user._id);

  const [active, settings] = await Promise.all([
    Subscription.findOne({
      user: req.user._id,
      status: 'active',
      expiresAt: { $gt: new Date() },
    }).lean(),
    loadSettings(),
  ]);

  res.status(200).json({
    subscription: serializeSubscription(active),
    planPrice: settings.subscriptionPrice,
    discountPercent: settings.subscriptionDiscountPercent,
    currency: 'INR',
  });
});

module.exports = {
  createOrder,
  verify,
  getMySubscription,
  addOneCalendarMonth,
};
