const mongoose = require('mongoose');

const discountSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  fromRating: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Rating',
    required: true,
  },
  percent: {
    type: Number,
    required: true,
    min: 2,
    max: 5,
  },
  status: {
    type: String,
    enum: ['active', 'used', 'expired'],
    default: 'active',
  },
  usedOnSession: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Session',
    default: null,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

discountSchema.index({ user: 1, status: 1 });

module.exports = mongoose.model('Discount', discountSchema);
