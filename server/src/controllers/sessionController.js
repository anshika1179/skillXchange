const mongoose = require('mongoose');
const Session = require('../models/Session');
const Skill = require('../models/Skill');
const User = require('../models/User');
const Payment = require('../models/Payment');
const Discount = require('../models/Discount');
const env = require('../config/env');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const publicUser = require('../utils/publicUser');
const { priceForSkill, quote } = require('../services/pricingService');
const { loadSettings } = require('../config/settings');
const { zonedDateTimeToUtc } = require('../utils/time');
const { refundForCancellation } = require('../services/refundService');
const razorpayClient = require('../services/razorpayClient');

const ACTIVE_HOLD_STATUSES = ['pending_payment', 'confirmed'];

async function expireStaleSessions() {
  const cutoff = new Date(Date.now() - env.unpaidSessionTtlMinutes * 60 * 1000);
  await Session.updateMany(
    { status: 'pending_payment', createdAt: { $lt: cutoff } },
    { $set: { status: 'expired', slotHeld: null } }
  );
}

async function buildSlots(teacherId, dateStr, excludeSessionId = null) {
  await expireStaleSessions();

  const dayStart = zonedDateTimeToUtc(dateStr, 0, env.slotTimezone);
  const dayEnd = new Date(zonedDateTimeToUtc(dateStr, 24, env.slotTimezone).getTime() - 1);

  const filter = {
    teacher: teacherId,
    status: { $in: ACTIVE_HOLD_STATUSES },
    scheduledAt: { $gte: dayStart, $lte: dayEnd },
  };
  if (excludeSessionId && mongoose.Types.ObjectId.isValid(excludeSessionId)) {
    filter._id = { $ne: excludeSessionId };
  }

  const taken = await Session.find(filter)
    .select('scheduledAt')
    .lean();

  const takenSet = new Set(taken.map((s) => new Date(s.scheduledAt).toISOString()));
  const now = Date.now();
  const slots = [];

  for (let hour = 9; hour < 21; hour += 1) {
    const startAt = zonedDateTimeToUtc(dateStr, hour, env.slotTimezone);
    const endAt = new Date(startAt.getTime() + 60 * 60 * 1000);
    const iso = startAt.toISOString();
    const available = startAt.getTime() > now && !takenSet.has(iso);
    slots.push({ startAt: iso, endAt: endAt.toISOString(), available });
  }

  return slots;
}

const createSession = asyncHandler(async (req, res) => {
  await expireStaleSessions();

  const { skillId, scheduledAt } = req.body;
  if (!mongoose.Types.ObjectId.isValid(skillId)) {
    throw new ApiError(404, 'NOT_FOUND', 'Skill not found');
  }

  const startDate = new Date(scheduledAt);
  if (Number.isNaN(startDate.getTime())) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid scheduledAt date', {
      scheduledAt: 'Invalid scheduledAt date',
    });
  }

  if (startDate.getTime() <= Date.now()) {
    throw new ApiError(422, 'PAST_SLOT', 'Scheduled time must be in the future');
  }

  const skill = await Skill.findById(skillId);
  if (!skill || !skill.isActive) {
    throw new ApiError(404, 'NOT_FOUND', 'Skill not found');
  }

  if (skill.owner.toString() === req.user._id.toString()) {
    throw new ApiError(403, 'FORBIDDEN', 'You cannot book your own skill');
  }

  const conflict = await Session.findOne({
    teacher: skill.owner,
    scheduledAt: startDate,
    status: { $in: ACTIVE_HOLD_STATUSES },
  });

  if (conflict) {
    throw new ApiError(409, 'SLOT_TAKEN', 'That slot is already held');
  }

  const [teacher, settings] = await Promise.all([
    User.findById(skill.owner),
    loadSettings(),
  ]);
  const price = await quote({ skill, teacher, learner: req.user, settings });

  let session;
  try {
    session = await Session.create({
      teacher: skill.owner,
      learner: req.user._id,
      skill: skill._id,
      scheduledAt: startDate,
      durationMinutes: skill.durationMinutes,
      status: 'pending_payment',
      basePrice: skill.basePrice,
      boostApplied: price.boostAmount,
      discountApplied: price.discountAmount || null,
      appliedDiscountId: price.discountId || null,
      slotHeld: true,
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'SLOT_TAKEN', 'That slot is already held');
    }
    throw err;
  }

  res.status(201).json({ session, price });
});

const listMine = asyncHandler(async (req, res) => {
  await expireStaleSessions();

  const role = req.query.role || 'learner';
  if (role !== 'learner' && role !== 'teacher') {
    throw new ApiError(400, 'VALIDATION_ERROR', 'role must be learner or teacher');
  }

  const filter = role === 'teacher' ? { teacher: req.user._id } : { learner: req.user._id };

  const items = await Session.find(filter)
    .sort({ scheduledAt: -1 })
    .populate('teacher', 'name bio ratingAvg ratingCount sessionsTaught')
    .populate('learner', 'name bio ratingAvg ratingCount sessionsTaught')
    .populate('skill', 'name category level durationMinutes')
    .lean();

  const sanitized = items.map((s) => ({
    ...s,
    teacher: publicUser(s.teacher),
    learner: publicUser(s.learner),
  }));

  res.status(200).json({ items: sanitized, count: sanitized.length });
});

const getOne = asyncHandler(async (req, res) => {
  await expireStaleSessions();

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

  const [teacher, learner, skill, payment] = await Promise.all([
    User.findById(session.teacher).lean(),
    User.findById(session.learner).lean(),
    Skill.findById(session.skill).lean(),
    Payment.findOne({ session: session._id }).lean(),
  ]);

  res.status(200).json({
    session,
    teacher: publicUser(teacher),
    learner: publicUser(learner),
    skill,
    payment: payment || null,
  });
});

const cancelSession = asyncHandler(async (req, res) => {
  await expireStaleSessions();

  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Session not found');
  }

  const session = await Session.findById(id);
  if (!session) {
    throw new ApiError(404, 'NOT_FOUND', 'Session not found');
  }

  const callerId = req.user._id.toString();
  const isLearner = session.learner.toString() === callerId;
  const isTeacher = session.teacher.toString() === callerId;

  if (!isLearner && !isTeacher) {
    throw new ApiError(403, 'FORBIDDEN', 'Only a participant can cancel this session');
  }

  if (session.status !== 'pending_payment' && session.status !== 'confirmed') {
    throw new ApiError(409, 'INVALID_STATE', `Cannot cancel a session that is ${session.status}`);
  }

  const cancelledBy = isTeacher ? 'teacher' : 'learner';
  let payment = null;
  let refundAmount = 0;

  if (session.status === 'confirmed') {
    payment = await Payment.findOne({ session: session._id });
    const calc = refundForCancellation({ session, payment, cancelledBy });
    refundAmount = calc.refundAmount;

    if (payment) {
      if (payment.paymentId && refundAmount > 0) {
        await razorpayClient.refundPayment({ paymentId: payment.paymentId, amount: refundAmount });
      }
      payment.refundAmount = refundAmount;
      payment.status = calc.paymentStatus;
      payment.teacherPayout = calc.teacherPayout;
      await payment.save();
    }
  }

  session.status = isTeacher ? 'cancelled_by_teacher' : 'cancelled_by_learner';
  session.cancelledAt = new Date();
  session.refundAmount = refundAmount;
  session.slotHeld = null;
  await session.save();

  if (session.appliedDiscountId) {
    const discount = await Discount.findById(session.appliedDiscountId);
    if (
      discount &&
      discount.status === 'used' &&
      discount.usedOnSession &&
      discount.usedOnSession.toString() === session._id.toString()
    ) {
      const isExpired = discount.expiresAt && new Date(discount.expiresAt).getTime() <= Date.now();
      discount.status = isExpired ? 'expired' : 'active';
      discount.usedOnSession = null;
      await discount.save();
    }
  }

  res.status(200).json({ session, refundAmount, payment });
});

const markAttendance = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Session not found');
  }

  const session = await Session.findById(id);
  if (!session) {
    throw new ApiError(404, 'NOT_FOUND', 'Session not found');
  }

  if (session.learner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'FORBIDDEN', 'Only the learner can mark attendance');
  }

  if (session.status === 'completed' || session.learnerAttended) {
    throw new ApiError(409, 'ALREADY_COMPLETED', 'Attendance already marked');
  }

  if (session.status !== 'confirmed') {
    throw new ApiError(409, 'INVALID_STATE', 'Only confirmed sessions can be marked attended');
  }

  if (new Date(session.scheduledAt).getTime() > Date.now()) {
    throw new ApiError(422, 'TOO_EARLY', 'Cannot mark attendance before the scheduled time');
  }

  session.learnerAttended = true;
  session.status = 'completed';
  await session.save();

  await User.findByIdAndUpdate(session.teacher, { $inc: { sessionsTaught: 1 } });

  res.status(200).json({ session });
});

const rescheduleSession = asyncHandler(async (req, res) => {
  await expireStaleSessions();

  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Session not found');
  }

  const session = await Session.findById(id);
  if (!session) {
    throw new ApiError(404, 'NOT_FOUND', 'Session not found');
  }

  if (session.learner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'FORBIDDEN', 'Only the learner can reschedule this session');
  }

  if (session.status !== 'confirmed') {
    throw new ApiError(409, 'INVALID_STATE', `Cannot reschedule a session that is ${session.status}`);
  }

  const startDate = new Date(req.body.scheduledAt);
  if (Number.isNaN(startDate.getTime())) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid scheduledAt date');
  }

  if (startDate.getTime() <= Date.now()) {
    throw new ApiError(422, 'PAST_SLOT', 'Scheduled time must be in the future');
  }

  const conflict = await Session.findOne({
    teacher: session.teacher,
    scheduledAt: startDate,
    status: { $in: ACTIVE_HOLD_STATUSES },
    _id: { $ne: session._id },
  });

  if (conflict) {
    throw new ApiError(409, 'SLOT_TAKEN', 'That slot is already held');
  }

  session.scheduledAt = startDate;
  try {
    await session.save();
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'SLOT_TAKEN', 'That slot is already held');
    }
    throw err;
  }

  res.status(200).json({ session });
});

module.exports = {
  buildSlots,
  expireStaleSessions,
  createSession,
  listMine,
  getOne,
  cancelSession,
  rescheduleSession,
  markAttendance,
};
