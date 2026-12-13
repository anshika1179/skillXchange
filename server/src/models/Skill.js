const mongoose = require('mongoose');

function slugify(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const skillSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 100,
  },
  slug: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  category: {
    type: String,
    required: true,
    trim: true,
    maxlength: 60,
  },
  description: {
    type: String,
    default: '',
    trim: true,
    maxlength: 600,
  },
  level: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    required: true,
  },
  basePrice: {
    type: Number,
    required: true,
    validate: {
      validator: Number.isInteger,
      message: 'basePrice must be an integer in paise',
    },
  },
  durationMinutes: {
    type: Number,
    default: 60,
    enum: [30, 60, 90, 120],
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

skillSchema.pre('validate', function (next) {
  if (this.name) {
    this.slug = slugify(this.name);
  }
  next();
});

skillSchema.index({ owner: 1, slug: 1 }, { unique: true });
skillSchema.index({ isActive: 1, slug: 1 });

module.exports = mongoose.model('Skill', skillSchema);
