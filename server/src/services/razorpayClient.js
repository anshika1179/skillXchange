const crypto = require('crypto');
const Razorpay = require('razorpay');
const env = require('../config/env');
const ApiError = require('../utils/apiError');

function getClient() {
  if (!env.razorpayKeyId || !env.razorpayKeySecret) {
    throw new ApiError(503, 'PAYMENT_UNAVAILABLE', 'Razorpay test keys are not configured');
  }
  return new Razorpay({
    key_id: env.razorpayKeyId,
    key_secret: env.razorpayKeySecret,
  });
}

async function createOrder({ amount, receipt, notes }) {
  const client = getClient();
  return client.orders.create({
    amount,
    currency: 'INR',
    receipt,
    notes,
  });
}

function verifySignature({ orderId, paymentId, signature }) {
  if (!env.razorpayKeySecret) {
    throw new ApiError(503, 'PAYMENT_UNAVAILABLE', 'Razorpay test keys are not configured');
  }
  if (!orderId || !paymentId || !signature) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', env.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function refundPayment({ paymentId, amount }) {
  try {
    const client = getClient();
    return await client.payments.refund(paymentId, { amount });
  } catch (err) {
    console.error('Razorpay refund call failed (continuing with local record):', err.message);
    return null;
  }
}

module.exports = { createOrder, verifySignature, refundPayment };
