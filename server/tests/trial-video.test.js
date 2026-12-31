const { startTestDb, stopTestDb } = require('./setup');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Skill = require('../src/models/Skill');
const Session = require('../src/models/Session');
const Payment = require('../src/models/Payment');
const jwt = require('jsonwebtoken');
const env = require('../src/config/env');

beforeAll(async () => {
  await startTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await Promise.all([
    Payment.deleteMany({}),
    Session.deleteMany({}),
    Skill.deleteMany({}),
    User.deleteMany({}),
  ]);
});

async function makeUser(email, name = 'Test User') {
  const user = await User.create({
    name,
    email,
    passwordHash: 'hashed-password',
    role: 'student',
  });
  return { user, token: jwt.sign({ sub: user._id.toString() }, env.jwtSecret, { expiresIn: '1h' }) };
}

describe('Trial video call payment gating', () => {
  it('blocks trial call when user has no paid session', async () => {
    const learner = await makeUser('learner@test.com');

    const statusRes = await request(app)
      .get('/api/trial-video/status')
      .set('Authorization', `Bearer ${learner.token}`);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.allowed).toBe(false);

    const joinRes = await request(app)
      .post('/api/trial-video/join')
      .set('Authorization', `Bearer ${learner.token}`)
      .send({});
    expect(joinRes.status).toBe(403);
    expect(joinRes.body.error.code).toBe('PAYMENT_REQUIRED');
  });

  it('unlocks trial call status after verified successful payment', async () => {
    const teacher = await makeUser('teacher@test.com', 'Teacher');
    const learner = await makeUser('learner2@test.com', 'Learner');
    const skill = await Skill.create({
      owner: teacher.user._id,
      name: 'React Tutoring',
      slug: 'react-tutoring',
      category: 'Programming',
      level: 'beginner',
      basePrice: 50000,
      durationMinutes: 60,
    });
    const session = await Session.create({
      teacher: teacher.user._id,
      learner: learner.user._id,
      skill: skill._id,
      scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      durationMinutes: 60,
      status: 'confirmed',
      basePrice: 50000,
      amountPaid: 50000,
    });
    await Payment.create({
      session: session._id,
      payer: learner.user._id,
      amount: 50000,
      orderId: 'order_test_1',
      paymentId: 'pay_test_1',
      signatureVerified: true,
      status: 'paid',
    });

    const statusRes = await request(app)
      .get('/api/trial-video/status')
      .set('Authorization', `Bearer ${learner.token}`);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.allowed).toBe(true);
    expect(statusRes.body.skillTitle).toBe('React Tutoring');

    const bySessionRes = await request(app)
      .get(`/api/trial-video/status?sessionId=${session._id}`)
      .set('Authorization', `Bearer ${teacher.token}`);
    expect(bySessionRes.status).toBe(200);
    expect(bySessionRes.body.allowed).toBe(true);
  });
});
