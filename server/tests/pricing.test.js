const mongoose = require('mongoose');
const { startTestDb, stopTestDb } = require('./setup');
const Discount = require('../src/models/Discount');
const {
  priceForSkill,
  issueDiscountForRating,
  bestActiveDiscount,
} = require('../src/services/pricingService');

beforeAll(async () => {
  await startTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await Discount.deleteMany({});
});

describe('Pricing and discounts', () => {
  it('maps every score 1..5 to the right discount percent and 30-day expiry', async () => {
    const userId = new mongoose.Types.ObjectId();
    const expected = { 5: 5, 4: 4, 3: 3, 2: 2, 1: 2 };

    for (const [scoreStr, percent] of Object.entries(expected)) {
      const d = await issueDiscountForRating({
        userId,
        ratingId: new mongoose.Types.ObjectId(),
        score: Number(scoreStr),
      });
      expect(d.percent).toBe(percent);
      const diffDays = Math.round((d.expiresAt.getTime() - d.createdAt.getTime()) / (1000 * 60 * 60 * 24));
      expect(diffDays).toBe(30);
    }
  });

  it('picks the highest active discount and ignores expired ones', async () => {
    const userId = new mongoose.Types.ObjectId();
    const future = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    const past = new Date(Date.now() - 24 * 60 * 60 * 1000);

    await Discount.create([
      { user: userId, fromRating: new mongoose.Types.ObjectId(), percent: 3, status: 'active', expiresAt: future },
      { user: userId, fromRating: new mongoose.Types.ObjectId(), percent: 5, status: 'active', expiresAt: future },
      { user: userId, fromRating: new mongoose.Types.ObjectId(), percent: 5, status: 'active', expiresAt: past },
    ]);

    const best = await bestActiveDiscount(userId);
    expect(best.percent).toBe(5);

    const price = priceForSkill({ basePrice: 20000 }, { ratingCount: 1 }, best);
    expect(price.discountPercent).toBe(5);
    expect(price.discountAmount).toBe(1000);
    expect(price.effectivePrice).toBe(19000);
  });
});
