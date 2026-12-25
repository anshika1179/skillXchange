const mongoose = require('mongoose');

const SUBSCRIPTION_STATUSES = ['pending', 'active', 'expired', 'cancelled'];

const subscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    plan: {
      type: String,
      required: true,
      default: 'monthly',
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    status: {
      type: String,
      enum: SUBSCRIPTION_STATUSES,
      default: 'pending',
    },
    startedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    orderId: {
      type: String,
      required: true,
      unique: true,
    },
    paymentId: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

// Guarantee at most one active subscription per learner at the DB level
subscriptionSchema.index(
  { user: 1 },
  { unique: true, partialFilterExpression: { status: 'active' } }
);

module.exports = mongoose.model('Subscription', subscriptionSchema);
