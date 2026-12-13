const ApiError = require('../utils/apiError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(schema) {
  return (req, res, next) => {
    const body = req.body || {};
    const fields = {};

    for (const [key, rules] of Object.entries(schema)) {
      const value = body[key];
      const isEmpty = value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

      if (rules.required && isEmpty) {
        fields[key] = `${key} is required`;
        continue;
      }

      if (isEmpty) continue;

      if (rules.type === 'string' && typeof value !== 'string') {
        fields[key] = `${key} must be a string`;
        continue;
      }

      if (rules.type === 'number' && (typeof value !== 'number' || Number.isNaN(value))) {
        fields[key] = `${key} must be a number`;
        continue;
      }

      if (rules.email && (typeof value !== 'string' || !EMAIL_RE.test(value.trim()))) {
        fields[key] = 'Invalid email address';
        continue;
      }

      if (typeof value === 'string') {
        const len = value.trim().length;
        if (rules.min !== undefined && len < rules.min) {
          fields[key] = `${key} must be at least ${rules.min} characters`;
          continue;
        }
        if (rules.max !== undefined && len > rules.max) {
          fields[key] = `${key} must be at most ${rules.max} characters`;
          continue;
        }
      }

      if (typeof value === 'number') {
        if (rules.min !== undefined && value < rules.min) {
          fields[key] = `${key} must be at least ${rules.min}`;
          continue;
        }
        if (rules.max !== undefined && value > rules.max) {
          fields[key] = `${key} must be at most ${rules.max}`;
          continue;
        }
      }
    }

    if (Object.keys(fields).length > 0) {
      return next(new ApiError(400, 'VALIDATION_ERROR', 'Validation failed', fields));
    }

    next();
  };
}

module.exports = validate;
