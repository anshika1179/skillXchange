const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const Session = require('../models/Session');
const Discount = require('../models/Discount');
const env = require('../config/env');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const razorpayClient = require('../services/razorpayClient');
const { bestActiveDiscount } = require('../services/pricingService');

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
  const discount = await bestActiveDiscount(req.user._id);
  const discountAmount = discount ? Math.round((afterBoost * discount.percent) / 100) : 0;
  const amount = Math.max(0, afterBoost - discountAmount);

  if (discount) {
    session.discountApplied = discountAmount;
    await session.save();
  }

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

  // Commission is added in Task 9; for Task 6 commission is 0 and teacherPayout equals amount.
  payment.paymentId = paymentId;
  payment.signatureVerified = true;
  payment.status = 'paid';
  payment.commissionRate = 0;
  payment.commissionAmount = 0;
  payment.teacherPayout = payment.amount;
  await payment.save();

  if (session.status !== 'pending_payment') {
    throw new ApiError(409, 'INVALID_STATE', 'Session is no longer pending payment');
  }

  session.status = 'confirmed';
  session.amountPaid = payment.amount;
  await session.save();

  if (session.discountApplied > 0) {
    const activeDiscount = await bestActiveDiscount(req.user._id);
    if (activeDiscount) {
      await Discount.findByIdAndUpdate(activeDiscount._id, {
        $set: { status: 'used', usedOnSession: session._id },
      });
    }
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

module.exports = { createOrder, verify, getSessionPayment };
