const mongoose = require('mongoose');

const SESSION_STATUSES = [
  'pending_payment',
  'confirmed',
  'completed',
  'cancelled_by_learner',
  'cancelled_by_teacher',
  'expired',
];

const sessionSchema = new mongoose.Schema({
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  learner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  skill: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Skill',
    required: true,
  },
  scheduledAt: {
    type: Date,
    required: true,
  },
  durationMinutes: {
    type: Number,
    required: true,
    default: 60,
  },
  status: {
    type: String,
    enum: SESSION_STATUSES,
    default: 'pending_payment',
  },
  basePrice: {
    type: Number,
    required: true,
  },
  boostApplied: {
    type: Number,
    default: 0,
  },
  discountApplied: {
    type: Number,
    default: null,
  },
  appliedDiscountId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Discount',
    default: null,
  },
  amountPaid: {
    type: Number,
    default: 0,
  },
  teacherAttended: {
    type: Boolean,
    default: false,
  },
  learnerAttended: {
    type: Boolean,
    default: false,
  },
  cancelledAt: {
    type: Date,
    default: null,
  },
  refundAmount: {
    type: Number,
    default: 0,
  },
  slotHeld: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

sessionSchema.index(
  { teacher: 1, scheduledAt: 1 },
  { unique: true, partialFilterExpression: { slotHeld: true } }
);
sessionSchema.index({ learner: 1, scheduledAt: -1 });

module.exports = mongoose.model('Session', sessionSchema);
