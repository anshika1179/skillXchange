const settings = require('../config/settings');

function priceForSkill(skill, teacher) {
  const basePrice = skill.basePrice;
  const isNewTeacher = Boolean(teacher && teacher.ratingCount === 0);
  const boostPercent = isNewTeacher ? settings.newTeacherBoostPercent : 0;
  const boostAmount = isNewTeacher ? Math.round((basePrice * boostPercent) / 100) : 0;
  const effectivePrice = basePrice - boostAmount;

  return {
    basePrice,
    boostPercent,
    boostAmount,
    effectivePrice,
    isNewTeacher,
  };
}

module.exports = { priceForSkill };
