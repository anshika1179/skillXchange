const mongoose = require('mongoose');
const Skill = require('../models/Skill');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const publicUser = require('../utils/publicUser');
const { searchSkills, matchForUser } = require('../services/matchingService');
const { priceForSkill } = require('../services/pricingService');
const { buildSlots } = require('./sessionController');

const LEVELS = ['beginner', 'intermediate', 'advanced'];
const DURATIONS = [30, 60, 90, 120];
const MIN_PRICE_PAISE = 1000;

function validatePrice(basePrice) {
  if (typeof basePrice !== 'number' || !Number.isInteger(basePrice)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'basePrice must be an integer in paise', {
      basePrice: 'Price must be an integer in paise',
    });
  }
  if (basePrice < MIN_PRICE_PAISE) {
    throw new ApiError(422, 'MIN_PRICE', `Minimum price is ${MIN_PRICE_PAISE} paise (Rs 10)`, {
      basePrice: `Minimum price is ${MIN_PRICE_PAISE} paise`,
    });
  }
}

const listMine = asyncHandler(async (req, res) => {
  const items = await Skill.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json({ items, count: items.length });
});

const createSkill = asyncHandler(async (req, res) => {
  const { name, category, description = '', level, basePrice, durationMinutes = 60 } = req.body;

  if (!LEVELS.includes(level)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid skill level', {
      level: `Level must be one of: ${LEVELS.join(', ')}`,
    });
  }

  if (!DURATIONS.includes(durationMinutes)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid duration', {
      durationMinutes: `Duration must be one of: ${DURATIONS.join(', ')}`,
    });
  }

  validatePrice(basePrice);

  try {
    const skill = await Skill.create({
      owner: req.user._id,
      name: name.trim(),
      category: category.trim(),
      description: String(description).trim(),
      level,
      basePrice,
      durationMinutes,
    });
    res.status(201).json({ skill });
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'DUPLICATE_SKILL', 'You already have a skill with this name', {
        name: 'You already have a skill with this name',
      });
    }
    throw err;
  }
});

const updateSkill = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Skill not found');
  }

  const skill = await Skill.findById(id);
  if (!skill) {
    throw new ApiError(404, 'NOT_FOUND', 'Skill not found');
  }

  if (skill.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'FORBIDDEN', 'You can only edit your own skills');
  }

  const { name, category, description, level, basePrice, durationMinutes, isActive } = req.body;

  if (level !== undefined && !LEVELS.includes(level)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid skill level', {
      level: `Level must be one of: ${LEVELS.join(', ')}`,
    });
  }

  if (durationMinutes !== undefined && !DURATIONS.includes(durationMinutes)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid duration', {
      durationMinutes: `Duration must be one of: ${DURATIONS.join(', ')}`,
    });
  }

  if (basePrice !== undefined) {
    validatePrice(basePrice);
    skill.basePrice = basePrice;
  }

  if (name !== undefined) skill.name = name.trim();
  if (category !== undefined) skill.category = category.trim();
  if (description !== undefined) skill.description = String(description).trim();
  if (level !== undefined) skill.level = level;
  if (durationMinutes !== undefined) skill.durationMinutes = durationMinutes;
  if (typeof isActive === 'boolean') skill.isActive = isActive;

  try {
    await skill.save();
    res.status(200).json({ skill });
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'DUPLICATE_SKILL', 'You already have a skill with this name', {
        name: 'You already have a skill with this name',
      });
    }
    throw err;
  }
});

const deactivateSkill = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Skill not found');
  }

  const skill = await Skill.findById(id);
  if (!skill) {
    throw new ApiError(404, 'NOT_FOUND', 'Skill not found');
  }

  if (skill.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'FORBIDDEN', 'You can only deactivate your own skills');
  }

  skill.isActive = false;
  await skill.save();
  res.status(200).json({ skill });
});

const search = asyncHandler(async (req, res) => {
  const { q = '', category = '' } = req.query;
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 12 : Number(req.query.limit);

  if (!Number.isInteger(page) || page < 1) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'page must be a positive integer');
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'limit must be an integer between 1 and 50');
  }

  const result = await searchSkills({ q, category, page, limit });
  const items = result.skills.map((skill) => {
    const teacher = skill.owner;
    return {
      skill: { ...skill, owner: teacher?._id || skill.owner },
      teacher: publicUser(teacher),
      price: priceForSkill(skill, teacher),
    };
  });

  res.status(200).json({
    items,
    count: result.count,
    page: result.page,
    limit: result.limit,
  });
});

const matches = asyncHandler(async (req, res) => {
  const result = await matchForUser(req.user._id);
  const items = result.skills.map((skill) => {
    const teacher = skill.owner;
    return {
      skill: { ...skill, owner: teacher?._id || skill.owner },
      teacher: publicUser(teacher),
      price: priceForSkill(skill, teacher),
    };
  });

  res.status(200).json({ items, count: result.count });
});

const getOne = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Skill not found');
  }

  const skill = await Skill.findById(id)
    .populate('owner', 'name bio ratingAvg ratingCount sessionsTaught')
    .lean();

  if (!skill || !skill.isActive) {
    throw new ApiError(404, 'NOT_FOUND', 'Skill not found');
  }

  const teacher = skill.owner;
  res.status(200).json({
    skill: { ...skill, owner: teacher?._id || skill.owner },
    teacher: publicUser(teacher),
    price: priceForSkill(skill, teacher),
  });
});

const getSlots = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { date, excludeSession } = req.query;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Skill not found');
  }

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'date query param (YYYY-MM-DD) is required');
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid date');
  }

  const maxDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  if (parsed.getTime() > maxDate.getTime()) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Date cannot be more than 30 days ahead');
  }

  const skill = await Skill.findById(id).lean();
  if (!skill || !skill.isActive) {
    throw new ApiError(404, 'NOT_FOUND', 'Skill not found');
  }

  const excludeId =
    excludeSession && mongoose.Types.ObjectId.isValid(excludeSession) ? excludeSession : null;
  const slots = await buildSlots(skill.owner, date, excludeId);
  res.status(200).json({ date, slots });
});

module.exports = {
  search,
  matches,
  listMine,
  getOne,
  getSlots,
  createSkill,
  updateSkill,
  deactivateSkill,
};
