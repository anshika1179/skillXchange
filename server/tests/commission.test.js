const { splitPayment } = require('../src/services/commissionService');
const { priceForSkill } = require('../src/services/pricingService');

describe('Commission and new teacher boost', () => {
  it('charges 0% commission for an unrated teacher (ratingCount === 0)', () => {
    const res = splitPayment({ amount: 16000, teacher: { ratingCount: 0 } });
    expect(res).toEqual({
      commissionRate: 0,
      commissionAmount: 0,
      platformFeePercent: 100,
      platformFeeAmount: 0,
      teacherPayout: 16000,
    });
  });

  it('charges 10% commission for a rated teacher', () => {
    const res = splitPayment({ amount: 20000, teacher: { ratingCount: 1 } });
    expect(res).toEqual({
      commissionRate: 10,
      commissionAmount: 2000,
      platformFeePercent: 100,
      platformFeeAmount: 2000,
      teacherPayout: 18000,
    });
  });

  it('matches the documentation worked example (20000 -> 16000 -> 15360, 0 commission)', () => {
    const price = priceForSkill({ basePrice: 20000 }, { ratingCount: 0 }, { percent: 4 });
    expect(price.effectivePrice).toBe(15360);

    const split = splitPayment({ amount: price.effectivePrice, teacher: { ratingCount: 0 } });
    expect(split.commissionAmount).toBe(0);
    expect(split.teacherPayout).toBe(15360);
  });

  it('rounds odd amounts once and preserves commissionAmount + teacherPayout === amount', () => {
    const res = splitPayment({ amount: 155, teacher: { ratingCount: 2 } });
    expect(res.commissionAmount).toBe(16);
    expect(res.teacherPayout).toBe(139);
    expect(res.commissionAmount + res.teacherPayout).toBe(155);
  });
});
