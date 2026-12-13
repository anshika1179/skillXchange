function numberFromEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

module.exports = {
  commissionRate: numberFromEnv('COMMISSION_RATE', 10),
  newTeacherBoostPercent: numberFromEnv('NEW_TEACHER_BOOST_PERCENT', 20),
  discountValidDays: numberFromEnv('DISCOUNT_VALID_DAYS', 30),
  discountByScore: { 5: 5, 4: 4, 3: 3, 2: 2, 1: 2 },
  platformFeePercent: numberFromEnv('PLATFORM_FEE_PERCENT', 100),
};
