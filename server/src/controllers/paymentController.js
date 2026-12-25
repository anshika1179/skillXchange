const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const Session = require('../models/Session');
const Discount = require('../models/Discount');
const User = require('../models/User');
const env = require('../config/env');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const razorpayClient = require('../services/razorpayClient');
const { bestActiveDiscount, activeSubscriptionForUser } = require('../services/pricingService');
const { splitPayment } = require('../services/commissionService');
const { loadSettings } = require('../config/settings');

const createOrder = asyncHandler(async (req, res) => {
  const { sessionId } = req.body;
  if (!mongoose.Types.ObjectId.isValid(sessionId)) {
    throw new ApiError(404, 'NOT_FOUND', 'Session not found');
  }

  const session = await Session.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'NOT_FOUND', 'Session not found');
  }

  if (session.learner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'FORBIDDEN', 'Only the learner can pay for this session');
  }

  if (session.status !== 'pending_payment') {
    throw new ApiError(422, 'INVALID_STATE', 'Session is not pending payment');
  }

  const existingPaid = await Payment.findOne({ session: session._id, status: 'paid' });
  if (existingPaid) {
    throw new ApiError(409, 'ALREADY_PAID', 'A paid payment already exists for this session');
  }

  const afterBoost = Math.max(0, session.basePrice - (session.boostApplied || 0));
  const [subscription, settings] = await Promise.all([
    activeSubscriptionForUser(req.user._id),
    loadSettings(),
  ]);
  const passPercent = subscription ? (settings.subscriptionDiscountPercent ?? 10) : 0;

  let ratingDiscount = null;
  if (session.appliedDiscountId) {
    ratingDiscount = await Discount.findOne({
      _id: session.appliedDiscountId,
      user: req.user._id,
      status: 'active',
      expiresAt: { $gt: new Date() },
    }).lean();
  }
  if (!ratingDiscount) {
    ratingDiscount = await bestActiveDiscount(req.user._id);
  }
  const ratingPercent = ratingDiscount ? ratingDiscount.percent : 0;

  // Never stack: apply ONLY the higher discount between active pass and rating discount.
  let discountAmount = 0;
  if (passPercent >= ratingPercent && passPercent > 0) {
    discountAmount = Math.round((afterBoost * passPercent) / 100);
    session.appliedDiscountId = null;
  } else if (ratingPercent > 0) {
    discountAmount = Math.round((afterBoost * ratingPercent) / 100);
    session.appliedDiscountId = ratingDiscount._id;
  } else {
    session.appliedDiscountId = null;
  }
  session.discountApplied = discountAmount || null;
  await session.save();
  const amount = Math.max(0, afterBoost - discountAmount);

  const order = await razorpayClient.createOrder({
    amount,
    receipt: `sx_${session._id.toString()}`,
    notes: { sessionId: session._id.toString() },
  });

  const payment = await Payment.findOneAndUpdate(
    { session: session._id },
    {
      $set: {
        payer: req.user._id,
        amount,
        currency: 'INR',
        gateway: 'razorpay',
        mode: 'test',
        orderId: order.id,
        status: 'created',
        signatureVerified: false,
      },
    },
    { new: true, upsert: true }
  );

  res.status(201).json({
    orderId: order.id,
    amount,
    currency: 'INR',
    keyId: env.razorpayKeyId,
    payment,
  });
});

const verify = asyncHandler(async (req, res) => {
  const { orderId, paymentId, signature } = req.body;

  const payment = await Payment.findOne({ orderId });
  if (!payment) {
    throw new ApiError(404, 'NOT_FOUND', 'Payment order not found');
  }

  if (payment.payer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'FORBIDDEN', 'Only the learner can verify this payment');
  }

  if (payment.status === 'paid' && payment.signatureVerified) {
    throw new ApiError(409, 'ALREADY_VERIFIED', 'Payment has already been verified');
  }

  const valid = razorpayClient.verifySignature({ orderId, paymentId, signature });
  if (!valid) {
    throw new ApiError(422, 'INVALID_SIGNATURE', 'Payment signature verification failed');
  }

  const session = await Session.findById(payment.session);
  if (!session) {
    throw new ApiError(404, 'NOT_FOUND', 'Session not found');
  }

  // Expire stale pending_payment session before confirming
  const ttlCutoff = Date.now() - env.unpaidSessionTtlMinutes * 60 * 1000;
  if (session.status === 'pending_payment' && new Date(session.createdAt).getTime() < ttlCutoff) {
    session.status = 'expired';
    session.slotHeld = null;
    await session.save();
  }

  if (session.status !== 'pending_payment') {
    payment.paymentId = paymentId;
    payment.signatureVerified = true;
    payment.status = 'refunded';
    payment.refundAmount = payment.amount;
    payment.commissionRate = 0;
    payment.commissionAmount = 0;
    payment.platformFeePercent = 0;
    payment.platformFeeAmount = 0;
    payment.teacherPayout = 0;
    await payment.save();

    try {
      await razorpayClient.refundPayment({ paymentId, amount: payment.amount });
    } catch {
      // refundPayment already logs and swallows gateway errors
    }

    throw new ApiError(
      409,
      'SESSION_NOT_CONFIRMABLE',
      'This session can no longer be confirmed. Your payment has been refunded.'
    );
  }

  const [teacher, settings] = await Promise.all([
    User.findById(session.teacher).lean(),
    loadSettings(),
  ]);
  const split = splitPayment({
    amount: payment.amount,
    teacher,
    settings,
  });

  payment.paymentId = paymentId;
  payment.signatureVerified = true;
  payment.status = 'paid';
  payment.commissionRate = split.commissionRate;
  payment.commissionAmount = split.commissionAmount;
  payment.platformFeePercent = split.platformFeePercent;
  payment.platformFeeAmount = split.platformFeeAmount;
  payment.teacherPayout = split.teacherPayout;
  await payment.save();

  session.status = 'confirmed';
  session.amountPaid = payment.amount;
  await session.save();

  if (session.appliedDiscountId) {
    await Discount.findOneAndUpdate(
      { _id: session.appliedDiscountId, status: 'active', expiresAt: { $gt: new Date() } },
      { $set: { status: 'used', usedOnSession: session._id } }
    );
  }

  res.status(200).json({ session, payment });
});

const getSessionPayment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Session not found');
  }

  const session = await Session.findById(id).lean();
  if (!session) {
    throw new ApiError(404, 'NOT_FOUND', 'Session not found');
  }

  const callerId = req.user._id.toString();
  if (session.teacher.toString() !== callerId && session.learner.toString() !== callerId) {
    throw new ApiError(403, 'FORBIDDEN', 'You are not a participant in this session');
  }

  const payment = await Payment.findOne({ session: session._id }).lean();
  if (!payment) {
    throw new ApiError(404, 'NOT_FOUND', 'No payment found for this session');
  }

  res.status(200).json({ payment });
});

const earningsSummary = asyncHandler(async (req, res) => {
  const teacherSessions = await Session.find({ teacher: req.user._id }).select('_id').lean();
  const sessionIds = teacherSessions.map((s) => s._id);

  const payments = await Payment.find({
    session: { $in: sessionIds },
    status: 'paid',
  }).lean();

  const grossPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const commissionTotal = payments.reduce((sum, p) => sum + (p.commissionAmount || 0), 0);
  const payoutTotal = payments.reduce((sum, p) => sum + (p.teacherPayout || 0), 0);

  res.status(200).json({
    sessionsTaught: req.user.sessionsTaught || 0,
    grossPaid,
    commissionTotal,
    payoutTotal,
  });
});

module.exports = { createOrder, verify, getSessionPayment, earningsSummary };
