let mockOrderCounter = 0;

jest.mock('../src/services/razorpayClient', () => ({
  createOrder: jest.fn(async ({ amount }) => {
    mockOrderCounter += 1;
    return { id: `order_sub_${mockOrderCounter}`, amount, currency: 'INR' };
  }),
  verifySignature: jest.fn(({ signature }) => signature === 'valid_sig'),
  refundPayment: jest.fn(async () => ({ id: 'rfnd_test' })),
}));

const request = require('supertest');
const { startTestDb, stopTestDb } = require('./setup');
const app = require('../src/app');
const User = require('../src/models/User');
const Subscription = require('../src/models/Subscription');
const { priceForSkill } = require('../src/services/pricingService');
const { addOneCalendarMonth } = require('../src/controllers/subscriptionController');

beforeAll(async () => {
  await startTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  jest.clearAllMocks();
  mockOrderCounter = 0;
  await Subscription.deleteMany({});
  await User.deleteMany({});
});

async function createUser(email, role = 'student') {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Test User',
    email,
    password: 'password123',
  });
  if (role !== 'student') {
    await User.findByIdAndUpdate(res.body.user.id, { $set: { role } });
  }
  return { token: res.body.token, user: res.body.user };
}

describe('Student Monthly Subscription', () => {
  it('returns null when learner has no active subscription', async () => {
    const learner = await createUser('learner@college.edu');
    const res = await request(app)
      .get('/api/users/me/subscription')
      .set('Authorization', `Bearer ${learner.token}`);

    expect(res.status).toBe(200);
    expect(res.body.subscription).toBeNull();
    expect(res.body.planPrice).toBeGreaterThan(0);
    expect(res.body.discountPercent).toBeGreaterThan(0);
  });

  it('blocks non-students from purchasing a subscription', async () => {
    const admin = await createUser('admin@college.edu', 'admin');
    const res = await request(app)
      .post('/api/subscriptions/order')
      .set('Authorization', `Bearer ${admin.token}`);

    expect(res.status).toBe(403);
  });

  it('ignores client-supplied price and completes order -> verify lifecycle idempotently', async () => {
    const learner = await createUser('learner@college.edu');

    const orderRes = await request(app)
      .post('/api/subscriptions/order')
      .set('Authorization', `Bearer ${learner.token}`)
      .send({ price: 1 }); // tampered price must be ignored

    expect(orderRes.status).toBe(201);
    expect(orderRes.body.amount).toBe(9900);
    expect(orderRes.body.subscription.status).toBe('pending');

    // Invalid signature must not activate
    const badSig = await request(app)
      .post('/api/subscriptions/verify')
      .set('Authorization', `Bearer ${learner.token}`)
      .send({
        orderId: orderRes.body.orderId,
        paymentId: 'pay_bad',
        signature: 'invalid',
      });
    expect(badSig.status).toBe(422);

    // Mismatched amount rejected
    const badAmt = await request(app)
      .post('/api/subscriptions/verify')
      .set('Authorization', `Bearer ${learner.token}`)
      .send({
        orderId: orderRes.body.orderId,
        paymentId: 'pay_1',
        signature: 'valid_sig',
        amount: 1,
      });
    expect(badAmt.status).toBe(422);

    // Mismatched currency rejected
    const badCurr = await request(app)
      .post('/api/subscriptions/verify')
      .set('Authorization', `Bearer ${learner.token}`)
      .send({
        orderId: orderRes.body.orderId,
        paymentId: 'pay_1',
        signature: 'valid_sig',
        currency: 'USD',
      });
    expect(badCurr.status).toBe(422);

    // Another user cannot verify this order
    const other = await createUser('other@college.edu');
    const wrongUser = await request(app)
      .post('/api/subscriptions/verify')
      .set('Authorization', `Bearer ${other.token}`)
      .send({
        orderId: orderRes.body.orderId,
        paymentId: 'pay_1',
        signature: 'valid_sig',
      });
    expect(wrongUser.status).toBe(403);

    // Valid verification activates subscription
    const verifyRes = await request(app)
      .post('/api/subscriptions/verify')
      .set('Authorization', `Bearer ${learner.token}`)
      .send({
        orderId: orderRes.body.orderId,
        paymentId: 'pay_ok_1',
        signature: 'valid_sig',
        amount: 9900,
        currency: 'INR',
      });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.subscription.status).toBe('active');
    expect(verifyRes.body.subscription.expiresAt).toBeTruthy();

    // Duplicate verification with same paymentId is idempotent
    const dupVerify = await request(app)
      .post('/api/subscriptions/verify')
      .set('Authorization', `Bearer ${learner.token}`)
      .send({
        orderId: orderRes.body.orderId,
        paymentId: 'pay_ok_1',
        signature: 'valid_sig',
      });
    expect(dupVerify.status).toBe(200);
    expect(dupVerify.body.subscription.id).toBe(verifyRes.body.subscription.id);

    // Second order while active is blocked
    const secondOrder = await request(app)
      .post('/api/subscriptions/order')
      .set('Authorization', `Bearer ${learner.token}`);
    expect(secondOrder.status).toBe(409);

    // GET returns active subscription
    const meRes = await request(app)
      .get('/api/users/me/subscription')
      .set('Authorization', `Bearer ${learner.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.subscription.status).toBe('active');
  });

  it('expires overdue subscriptions lazily and allows repurchase', async () => {
    const learner = await createUser('exp@college.edu');
    await Subscription.create({
      user: learner.user.id,
      plan: 'monthly',
      price: 9900,
      currency: 'INR',
      status: 'active',
      startedAt: new Date(Date.now() - 40 * 86400_000),
      expiresAt: new Date(Date.now() - 10 * 86400_000),
      orderId: 'order_expired_1',
      paymentId: 'pay_expired_1',
    });

    const getRes = await request(app)
      .get('/api/users/me/subscription')
      .set('Authorization', `Bearer ${learner.token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.subscription).toBeNull();

    const newOrder = await request(app)
      .post('/api/subscriptions/order')
      .set('Authorization', `Bearer ${learner.token}`);
    expect(newOrder.status).toBe(201);
  });

  it('clamps month-end dates properly when adding one calendar month', () => {
    const jan31 = new Date('2026-01-31T10:00:00.000Z');
    const next = addOneCalendarMonth(jan31);
    expect(next.toISOString().startsWith('2026-02-28')).toBe(true);
  });

  it('never stacks subscription discount and rating discount (applies higher only)', () => {
    const skill = { basePrice: 10000 };
    const ratedTeacher = { ratingCount: 5 };
    const activeSub = { status: 'active', expiresAt: new Date(Date.now() + 86400_000) };
    const expiredSub = { status: 'active', expiresAt: new Date(Date.now() - 86400_000) };
    const cfg = {
      newTeacherBoostPercent: 20,
      subscriptionDiscountPercent: 10,
    };

    const cases = [
      { rating: 0, sub: activeSub, passPct: 10, expectedPct: 10, source: 'subscription' },
      { rating: 5, sub: activeSub, passPct: 10, expectedPct: 10, source: 'subscription' },
      { rating: 10, sub: activeSub, passPct: 10, expectedPct: 10, source: 'subscription' },
      { rating: 15, sub: activeSub, passPct: 10, expectedPct: 15, source: 'rating' },
      { rating: 10, sub: null, passPct: 0, expectedPct: 10, source: 'rating' },
      { rating: 0, sub: null, passPct: 0, expectedPct: 0, source: null },
      { rating: 5, sub: expiredSub, passPct: 10, expectedPct: 5, source: 'rating' },
    ];

    for (const c of cases) {
      const discount = c.rating > 0 ? { percent: c.rating } : null;
      const res = priceForSkill(skill, ratedTeacher, discount, { ...cfg, subscriptionDiscountPercent: c.passPct }, c.sub);
      expect(res.discountPercent).toBe(c.expectedPct);
      expect(res.discountSource).toBe(c.source);
    }
  });
});
