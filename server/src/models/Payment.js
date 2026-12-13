const mongoose = require('mongoose');

const PAYMENT_STATUSES = ['created', 'paid', 'failed', 'partially_refunded', 'refunded'];

const paymentSchema = new mongoose.Schema({
  session: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Session',
    required: true,
    unique: true,
  },
  payer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  currency: {
    type: String,
    default: 'INR',
  },
  gateway: {
    type: String,
    default: 'razorpay',
  },
  mode: {
    type: String,
    default: 'test',
  },
  orderId: {
    type: String,
    required: true,
  },
  paymentId: {
    type: String,
    default: null,
  },
  signatureVerified: {
    type: Boolean,
    default: false,
  },
  status: {
    type: String,
    enum: PAYMENT_STATUSES,
    default: 'created',
  },
  commissionRate: {
    type: Number,
    default: 0,
  },
  commissionAmount: {
    type: Number,
    default: 0,
  },
  platformFeePercent: {
    type: Number,
    default: 100,
  },
  platformFeeAmount: {
    type: Number,
    default: 0,
  },
  teacherPayout: {
    type: Number,
    default: 0,
  },
  refundAmount: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Payment', paymentSchema);
