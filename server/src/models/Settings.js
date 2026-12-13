const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  key: {
    type: String,
    default: 'global',
    unique: true,
  },
  commissionRate: {
    type: Number,
    required: true,
    min: 0,
    max: 50,
  },
  newTeacherBoostPercent: {
    type: Number,
    required: true,
    min: 0,
    max: 50,
  },
  discountValidDays: {
    type: Number,
    required: true,
    min: 1,
    max: 365,
  },
  discountByScore: {
    type: Object,
    required: true,
  },
  platformFeePercent: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Settings', settingsSchema);
