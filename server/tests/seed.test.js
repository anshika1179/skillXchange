jest.mock('../src/services/razorpayClient', () => ({
  createOrder: jest.fn(async ({ amount }) => ({ id: `order_e2e_${amount}`, amount, currency: 'INR' })),
  verifySignature: jest.fn(() => true),
}));

const request = require('supertest');
const { startTestDb, stopTestDb } = require('./setup');
const app = require('../src/app');
const { seed } = require('../src/seed');
const User = require('../src/models/User');
const Skill = require('../src/models/Skill');
const Session = require('../src/models/Session');
const Payment = require('../src/models/Payment');
const Rating = require('../src/models/Rating');
const Discount = require('../src/models/Discount');

beforeAll(async () => {
  await startTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await Promise.all([
    Discount.deleteMany({}),
    Rating.deleteMany({}),
    Payment.deleteMany({}),
    Session.deleteMany({}),
    Skill.deleteMany({}),
    User.deleteMany({}),
  ]);
});

describe('Seed idempotency and end-to-end happy path', () => {
  it('runs seed() twice without duplicating users, skills, or sessions', async () => {
    await seed();
    await seed();

    expect(await User.countDocuments({})).toBe(7);
    expect(await Skill.countDocuments({})).toBe(8);
    expect(await Session.countDocuments({})).toBe(7);
    expect(await Payment.countDocuments({})).toBe(5);
    expect(await Rating.countDocuments({})).toBe(3);
    expect(await Discount.countDocuments({})).toBe(3);
  });

  it('completes the full flow from registration to second booking with earned discount', async () => {
    const teacherRes = await request(app).post('/api/auth/register').send({
      name: 'Teacher',
      email: 'e2e-teacher@college.edu',
      password: 'password123',
    });
    const learnerRes = await request(app).post('/api/auth/register').send({
      name: 'Learner',
      email: 'e2e-learner@college.edu',
      password: 'password123',
    });

    const skillRes = await request(app)
      .post('/api/skills')
      .set('Authorization', `Bearer ${teacherRes.body.token}`)
      .send({
        name: 'React basics',
        category: 'Programming',
        level: 'beginner',
        basePrice: 20000,
      });

    const slot1 = new Date(Date.now() + 24 * 60 * 60 * 1000);
    slot1.setUTCHours(10, 0, 0, 0);

    // First booking (new teacher boost: 20000 -> 16000)
    const book1 = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${learnerRes.body.token}`)
      .send({ skillId: skillRes.body.skill._id, scheduledAt: slot1.toISOString() });
    expect(book1.status).toBe(201);

    const order1 = await request(app)
      .post('/api/payments/order')
      .set('Authorization', `Bearer ${learnerRes.body.token}`)
      .send({ sessionId: book1.body.session._id });
    expect(order1.body.amount).toBe(16000);

    await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${learnerRes.body.token}`)
      .send({ orderId: order1.body.orderId, paymentId: 'pay_1', signature: 'ok' });

    // Move scheduledAt to the past so attendance can be marked
    await Session.findByIdAndUpdate(book1.body.session._id, {
      $set: { scheduledAt: new Date(Date.now() - 60 * 60 * 1000) },
    });

    const attend = await request(app)
      .post(`/api/sessions/${book1.body.session._id}/attendance`)
      .set('Authorization', `Bearer ${learnerRes.body.token}`);
    expect(attend.status).toBe(200);

    // Rate 5 stars -> earns 5% discount
    const rate = await request(app)
      .post(`/api/sessions/${book1.body.session._id}/rating`)
      .set('Authorization', `Bearer ${learnerRes.body.token}`)
      .send({ score: 5, comment: 'Awesome!' });
    expect(rate.status).toBe(201);
    expect(rate.body.discount.percent).toBe(5);

    // Second booking: teacher is now rated (20000 base), 5% discount -> 19000
    const slot2 = new Date(Date.now() + 48 * 60 * 60 * 1000);
    slot2.setUTCHours(11, 0, 0, 0);

    const book2 = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${learnerRes.body.token}`)
      .send({ skillId: skillRes.body.skill._id, scheduledAt: slot2.toISOString() });
    expect(book2.status).toBe(201);
    expect(book2.body.price.effectivePrice).toBe(19000);

    const order2 = await request(app)
      .post('/api/payments/order')
      .set('Authorization', `Bearer ${learnerRes.body.token}`)
      .send({ sessionId: book2.body.session._id });
    expect(order2.body.amount).toBe(19000);

    await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${learnerRes.body.token}`)
      .send({ orderId: order2.body.orderId, paymentId: 'pay_2', signature: 'ok' });

    const usedDiscount = await Discount.findById(rate.body.discount._id);
    expect(usedDiscount.status).toBe('used');
    expect(usedDiscount.usedOnSession.toString()).toBe(book2.body.session._id);
  });
});
