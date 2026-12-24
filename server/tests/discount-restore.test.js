const mongoose = require('mongoose');
const request = require('supertest');
const { startTestDb, stopTestDb } = require('./setup');
const app = require('../src/app');
const User = require('../src/models/User');
const Skill = require('../src/models/Skill');
const Session = require('../src/models/Session');
const Payment = require('../src/models/Payment');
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
    Payment.deleteMany({}),
    Session.deleteMany({}),
    Skill.deleteMany({}),
    User.deleteMany({}),
  ]);
});

async function createUsersAndSkill() {
  const teacherRes = await request(app).post('/api/auth/register').send({
    name: 'Teacher',
    email: 'teacher@college.edu',
    password: 'password123',
  });
  const learnerRes = await request(app).post('/api/auth/register').send({
    name: 'Learner',
    email: 'learner@college.edu',
    password: 'password123',
  });

  const skill = await Skill.create({
    owner: teacherRes.body.user.id,
    name: 'Python basics',
    category: 'Programming',
    level: 'beginner',
    basePrice: 20000,
  });

  return {
    teacher: teacherRes.body.user,
    teacherToken: teacherRes.body.token,
    learner: learnerRes.body.user,
    learnerToken: learnerRes.body.token,
    skill,
  };
}

describe('Discount restoration on session cancellation', () => {
  it('restores a used discount to active when learner cancels a confirmed session', async () => {
    const { teacher, learner, learnerToken, skill } = await createUsersAndSkill();
    const sessionId = new mongoose.Types.ObjectId();

    const discount = await Discount.create({
      user: learner.id,
      fromRating: new mongoose.Types.ObjectId(),
      percent: 5,
      status: 'used',
      usedOnSession: sessionId,
      expiresAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    });

    await Session.create({
      _id: sessionId,
      teacher: teacher.id,
      learner: learner.id,
      skill: skill._id,
      scheduledAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      durationMinutes: 60,
      status: 'confirmed',
      basePrice: 20000,
      amountPaid: 15200,
      appliedDiscountId: discount._id,
      slotHeld: true,
    });

    await Payment.create({
      session: sessionId,
      payer: learner.id,
      amount: 15200,
      orderId: 'order_disc_1',
      paymentId: 'pay_disc_1',
      signatureVerified: true,
      status: 'paid',
    });

    const res = await request(app)
      .post(`/api/sessions/${sessionId}/cancel`)
      .set('Authorization', `Bearer ${learnerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.refundAmount).toBe(7600);

    const updatedDiscount = await Discount.findById(discount._id);
    expect(updatedDiscount.status).toBe('active');
    expect(updatedDiscount.usedOnSession).toBeNull();
  });

  it('restores a used discount to active when teacher cancels a confirmed session', async () => {
    const { teacher, teacherToken, learner, skill } = await createUsersAndSkill();
    const sessionId = new mongoose.Types.ObjectId();

    const discount = await Discount.create({
      user: learner.id,
      fromRating: new mongoose.Types.ObjectId(),
      percent: 4,
      status: 'used',
      usedOnSession: sessionId,
      expiresAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    });

    await Session.create({
      _id: sessionId,
      teacher: teacher.id,
      learner: learner.id,
      skill: skill._id,
      scheduledAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      durationMinutes: 60,
      status: 'confirmed',
      basePrice: 20000,
      amountPaid: 15360,
      appliedDiscountId: discount._id,
      slotHeld: true,
    });

    await Payment.create({
      session: sessionId,
      payer: learner.id,
      amount: 15360,
      orderId: 'order_disc_2',
      paymentId: 'pay_disc_2',
      signatureVerified: true,
      status: 'paid',
    });

    const res = await request(app)
      .post(`/api/sessions/${sessionId}/cancel`)
      .set('Authorization', `Bearer ${teacherToken}`);

    expect(res.status).toBe(200);
    expect(res.body.refundAmount).toBe(15360);

    const updatedDiscount = await Discount.findById(discount._id);
    expect(updatedDiscount.status).toBe('active');
    expect(updatedDiscount.usedOnSession).toBeNull();
  });

  it('marks an expired discount as expired instead of active on cancellation', async () => {
    const { teacher, learner, learnerToken, skill } = await createUsersAndSkill();
    const sessionId = new mongoose.Types.ObjectId();

    const discount = await Discount.create({
      user: learner.id,
      fromRating: new mongoose.Types.ObjectId(),
      percent: 5,
      status: 'used',
      usedOnSession: sessionId,
      expiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    });

    await Session.create({
      _id: sessionId,
      teacher: teacher.id,
      learner: learner.id,
      skill: skill._id,
      scheduledAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      durationMinutes: 60,
      status: 'confirmed',
      basePrice: 20000,
      amountPaid: 15200,
      appliedDiscountId: discount._id,
      slotHeld: true,
    });

    await Payment.create({
      session: sessionId,
      payer: learner.id,
      amount: 15200,
      orderId: 'order_disc_3',
      paymentId: 'pay_disc_3',
      signatureVerified: true,
      status: 'paid',
    });

    const res = await request(app)
      .post(`/api/sessions/${sessionId}/cancel`)
      .set('Authorization', `Bearer ${learnerToken}`);

    expect(res.status).toBe(200);

    const updatedDiscount = await Discount.findById(discount._id);
    expect(updatedDiscount.status).toBe('expired');
    expect(updatedDiscount.usedOnSession).toBeNull();
  });

  it('leaves an active discount untouched when cancelling a pending_payment session', async () => {
    const { teacher, learner, learnerToken, skill } = await createUsersAndSkill();

    const discount = await Discount.create({
      user: learner.id,
      fromRating: new mongoose.Types.ObjectId(),
      percent: 5,
      status: 'active',
      usedOnSession: null,
      expiresAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    });

    const session = await Session.create({
      teacher: teacher.id,
      learner: learner.id,
      skill: skill._id,
      scheduledAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      durationMinutes: 60,
      status: 'pending_payment',
      basePrice: 20000,
      appliedDiscountId: discount._id,
      slotHeld: true,
    });

    const res = await request(app)
      .post(`/api/sessions/${session._id}/cancel`)
      .set('Authorization', `Bearer ${learnerToken}`);

    expect(res.status).toBe(200);

    const storedDiscount = await Discount.findById(discount._id);
    expect(storedDiscount.status).toBe('active');
    expect(storedDiscount.usedOnSession).toBeNull();
  });

  it('does not modify a discount that belongs to another session', async () => {
    const { teacher, learner, learnerToken, skill } = await createUsersAndSkill();
    const otherSessionId = new mongoose.Types.ObjectId();

    const discount = await Discount.create({
      user: learner.id,
      fromRating: new mongoose.Types.ObjectId(),
      percent: 5,
      status: 'used',
      usedOnSession: otherSessionId,
      expiresAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    });

    const session = await Session.create({
      teacher: teacher.id,
      learner: learner.id,
      skill: skill._id,
      scheduledAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      durationMinutes: 60,
      status: 'confirmed',
      basePrice: 20000,
      amountPaid: 16000,
      appliedDiscountId: discount._id,
      slotHeld: true,
    });

    const res = await request(app)
      .post(`/api/sessions/${session._id}/cancel`)
      .set('Authorization', `Bearer ${learnerToken}`);

    expect(res.status).toBe(200);

    const storedDiscount = await Discount.findById(discount._id);
    expect(storedDiscount.status).toBe('used');
    expect(storedDiscount.usedOnSession.toString()).toBe(otherSessionId.toString());
  });
});
