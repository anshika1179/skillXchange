const mongoose = require('mongoose');
const Skill = require('../models/Skill');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const publicUser = require('../utils/publicUser');
const { priceForSkill } = require('../services/pricingService');

const getMe = asyncHandler(async (req, res) => {
  const skills = await Skill.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json({
    user: publicUser.self(req.user),
    skills,
    learnTags: req.user.learnTags || [],
  });
});

const updateMe = asyncHandler(async (req, res) => {
  const { name, bio, learnTags } = req.body;

  if (name !== undefined) {
    req.user.name = name.trim();
  }

  if (bio !== undefined) {
    if (typeof bio !== 'string' || bio.length > 300) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Bio must be 300 characters or fewer', {
        bio: 'Bio must be 300 characters or fewer',
      });
    }
    req.user.bio = bio;
  }

  if (learnTags !== undefined) {
    if (!Array.isArray(learnTags)) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'learnTags must be an array of strings', {
        learnTags: 'learnTags must be an array of strings',
      });
    }
    const normalized = [];
    for (const tag of learnTags) {
      if (typeof tag !== 'string' || tag.trim() === '') {
        throw new ApiError(400, 'VALIDATION_ERROR', 'Each tag must be a non-empty string', {
          learnTags: 'Each tag must be a non-empty string',
        });
      }
      const clean = tag.trim().toLowerCase();
      if (!normalized.includes(clean)) {
        normalized.push(clean);
      }
    }
    req.user.learnTags = normalized;
  }

  await req.user.save();
  res.status(200).json({ user: publicUser.self(req.user) });
});

const getPublicTeacher = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Teacher not found');
  }

  const user = await User.findById(id).lean();
  if (!user) {
    throw new ApiError(404, 'NOT_FOUND', 'Teacher not found');
  }

  const rawSkills = await Skill.find({ owner: user._id, isActive: true }).sort({ createdAt: -1 }).lean();
  const skills = rawSkills.map((skill) => ({
    skill,
    price: priceForSkill(skill, user),
  }));

  res.status(200).json({
    user: publicUser(user),
    skills,
    priceSummary: {
      isNewTeacher: user.ratingCount === 0,
    },
  });
});

module.exports = { getMe, updateMe, getPublicTeacher };
