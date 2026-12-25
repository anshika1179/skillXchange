const Settings = require('../models/Settings');
const AuditLog = require('../models/AuditLog');
const Payment = require('../models/Payment');
const { loadSettings } = require('../config/settings');
const { recordChanges } = require('../services/auditService');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');

function validateSettingsBody(body) {
  const fields = {};

  if (body.commissionRate !== undefined) {
    if (typeof body.commissionRate !== 'number' || body.commissionRate < 0 || body.commissionRate > 50) {
      fields.commissionRate = 'commissionRate must be between 0 and 50';
    }
  }
  if (body.newTeacherBoostPercent !== undefined) {
    if (
      typeof body.newTeacherBoostPercent !== 'number' ||
      body.newTeacherBoostPercent < 0 ||
      body.newTeacherBoostPercent > 50
    ) {
      fields.newTeacherBoostPercent = 'newTeacherBoostPercent must be between 0 and 50';
    }
  }
  if (body.discountValidDays !== undefined) {
    if (
      typeof body.discountValidDays !== 'number' ||
      !Number.isInteger(body.discountValidDays) ||
      body.discountValidDays < 1 ||
      body.discountValidDays > 365
    ) {
      fields.discountValidDays = 'discountValidDays must be an integer between 1 and 365';
    }
  }
  if (body.platformFeePercent !== undefined) {
    if (
      typeof body.platformFeePercent !== 'number' ||
      body.platformFeePercent < 0 ||
      body.platformFeePercent > 100
    ) {
      fields.platformFeePercent = 'platformFeePercent must be between 0 and 100';
    }
  }
  if (body.discountByScore !== undefined) {
    if (typeof body.discountByScore !== 'object' || body.discountByScore === null) {
      fields.discountByScore = 'discountByScore must be an object';
    } else {
      for (const k of ['1', '2', '3', '4', '5']) {
        const v = body.discountByScore[k];
        if (typeof v !== 'number' || v < 0 || v > 10) {
          fields.discountByScore = 'discountByScore values must be between 0 and 10';
          break;
        }
      }
    }
  }

  if (Object.keys(fields).length > 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid settings values', fields);
  }
}

const getSettings = asyncHandler(async (req, res) => {
  const settings = await loadSettings();
  res.status(200).json({ settings });
});

const updateSettings = asyncHandler(async (req, res) => {
  validateSettingsBody(req.body || {});
  const before = await loadSettings();

  const after = {
    commissionRate: req.body.commissionRate ?? before.commissionRate,
    newTeacherBoostPercent: req.body.newTeacherBoostPercent ?? before.newTeacherBoostPercent,
    discountValidDays: req.body.discountValidDays ?? before.discountValidDays,
    discountByScore: req.body.discountByScore ?? before.discountByScore,
    platformFeePercent: req.body.platformFeePercent ?? before.platformFeePercent,
  };

  const auditLogId = await recordChanges({
    actor: req.user,
    before,
    after,
    ip: req.ip || '',
  });

  if (!auditLogId) {
    throw new ApiError(422, 'NO_CHANGES', 'No settings values were changed');
  }

  const updated = await Settings.findOneAndUpdate(
    { key: 'global' },
    {
      $set: {
        ...after,
        updatedBy: req.user._id,
        updatedAt: new Date(),
      },
    },
    { new: true }
  ).lean();

  res.status(200).json({
    settings: {
      commissionRate: updated.commissionRate,
      newTeacherBoostPercent: updated.newTeacherBoostPercent,
      discountValidDays: updated.discountValidDays,
      discountByScore: updated.discountByScore,
      platformFeePercent: updated.platformFeePercent,
    },
    auditLogId,
  });
});

const listAudit = asyncHandler(async (req, res) => {
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
  const field = req.query.field ? String(req.query.field).trim() : '';

  if (!Number.isInteger(page) || page < 1) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'page must be a positive integer');
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'limit must be between 1 and 100');
  }

  const filter = field ? { 'changes.field': field } : {};
  const skip = (page - 1) * limit;

  const [items, count] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(filter),
  ]);

  res.status(200).json({ items, count });
});

const revenueSummary = asyncHandler(async (req, res) => {
  const payments = await Payment.find({
    status: { $in: ['paid', 'partially_refunded', 'refunded'] },
  }).lean();

  let grossPaid = 0;
  let commissionTotal = 0;
  let platformFeeTotal = 0;
  let payoutTotal = 0;
  let refundTotal = 0;
  let retainedTotal = 0;
  let sessionsPaid = 0;
  let sessionsRefunded = 0;

  for (const p of payments) {
    grossPaid += p.amount || 0;
    if (p.status === 'paid') {
      sessionsPaid += 1;
      commissionTotal += p.commissionAmount || 0;
      platformFeeTotal += p.platformFeeAmount || 0;
      payoutTotal += p.teacherPayout || 0;
    } else {
      sessionsRefunded += 1;
      const refund = p.refundAmount || 0;
      refundTotal += refund;
      retainedTotal += Math.max(0, (p.amount || 0) - refund);
    }
  }

  const reserveTotal = commissionTotal - platformFeeTotal;

  res.status(200).json({
    grossPaid,
    commissionTotal,
    platformFeeTotal,
    reserveTotal,
    payoutTotal,
    refundTotal,
    retainedTotal,
    sessionsPaid,
    sessionsRefunded,
  });
});

module.exports = { getSettings, updateSettings, listAudit, revenueSummary };
