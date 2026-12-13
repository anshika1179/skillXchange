const mongoose = require('mongoose');
const Skill = require('../models/Skill');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');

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

module.exports = { listMine, createSkill, updateSkill, deactivateSkill };
