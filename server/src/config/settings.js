module.exports = {
  commissionRate: Number(process.env.COMMISSION_RATE) || 10,
  newTeacherBoostPercent: Number(process.env.NEW_TEACHER_BOOST_PERCENT) || 20,
  discountValidDays: Number(process.env.DISCOUNT_VALID_DAYS) || 30,
  discountByScore: { 5: 5, 4: 4, 3: 3, 2: 2, 1: 2 },
  platformFeePercent: Number(process.env.PLATFORM_FEE_PERCENT) || 100,
};
