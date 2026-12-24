const express = require('express');
const Skill = require('../models/Skill');
const asyncHandler = require('../utils/asyncHandler');
const publicUser = require('../utils/publicUser');
const { priceForSkill } = require('../services/pricingService');

const router = express.Router();

router.get(
  '/featured-teachers',
  asyncHandler(async (req, res) => {
    const skills = await Skill.find({ isActive: true })
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('owner', 'name bio ratingAvg ratingCount sessionsTaught')
      .lean();

    const items = skills.map((skill) => {
      const teacher = skill.owner;
      const price = priceForSkill(skill, teacher);
      return {
        skill: {
          _id: skill._id,
          name: skill.name,
          category: skill.category,
          level: skill.level,
          durationMinutes: skill.durationMinutes,
        },
        teacher: publicUser(teacher),
        price: {
          effectivePrice: price.effectivePrice,
          basePrice: price.basePrice,
          isNewTeacher: price.isNewTeacher,
        },
      };
    });

    res.status(200).json({ items, count: items.length });
  })
);

module.exports = router;
