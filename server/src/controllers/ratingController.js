const mongoose = require('mongoose');
const Rating = require('../models/Rating');
const Session = require('../models/Session');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const publicUser = require('../utils/publicUser');
const { issueDiscountForRating } = require('../services/pricingService');
const { loadSettings } = require('../config/settings');

const createRating = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Session not found');
  }

  const { score, comment = '' } = req.body;
  if (typeof score !== 'number' || !Number.isInteger(score) || score < 1 || score > 5) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'score must be an integer from 1 to 5', {
      score: 'Score must be an integer from 1 to 5',
    });
  }

  if (typeof comment !== 'string' || comment.length > 500) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'comment must be 500 characters or fewer', {
      comment: 'Comment must be 500 characters or fewer',
    });
  }

  const session = await Session.findById(id);
  if (!session) {
    throw new ApiError(404, 'NOT_FOUND', 'Session not found');
  }

  if (session.learner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'FORBIDDEN', 'Only the learner can rate this session');
  }

  if (session.status !== 'completed' || !session.learnerAttended) {
    throw new ApiError(403, 'NOT_ELIGIBLE', 'You can only rate a completed session you attended');
  }

  let rating;
  try {
    rating = await Rating.create({
      session: session._id,
      teacher: session.teacher,
      learner: req.user._id,
      score,
      comment: comment.trim(),
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'ALREADY_RATED', 'This session has already been rated');
    }
    throw err;
  }

  const stats = await Rating.aggregate([
    { $match: { teacher: session.teacher } },
    {
      $group: {
        _id: '$teacher',
        avg: { $avg: '$score' },
        count: { $sum: 1 },
      },
    },
  ]);

  const ratingAvg = stats.length > 0 ? Number(stats[0].avg.toFixed(2)) : 0;
  const ratingCount = stats.length > 0 ? stats[0].count : 0;

  const teacher = await User.findByIdAndUpdate(
    session.teacher,
    { $set: { ratingAvg, ratingCount } },
    { new: true }
  );

  const settings = await loadSettings();
  const discount = await issueDiscountForRating({
    userId: req.user._id,
    ratingId: rating._id,
    score,
    settings,
  });

  res.status(201).json({
    rating,
    teacher: publicUser(teacher),
    discount,
  });
});

const listForTeacher = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Teacher not found');
  }

  const teacher = await User.findById(id).lean();
  if (!teacher) {
    throw new ApiError(404, 'NOT_FOUND', 'Teacher not found');
  }

  const ratings = await Rating.find({ teacher: teacher._id })
    .sort({ createdAt: -1 })
    .populate('learner', 'name')
    .lean();

  const items = ratings.map((r) => ({
    ...r,
    learner: r.learner ? { id: r.learner._id.toString(), name: r.learner.name } : null,
  }));

  res.status(200).json({
    items,
    count: items.length,
    ratingAvg: teacher.ratingAvg,
    ratingCount: teacher.ratingCount,
  });
});

module.exports = { createRating, listForTeacher };
