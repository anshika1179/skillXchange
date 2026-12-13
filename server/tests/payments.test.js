jest.mock('../src/services/razorpayClient', () => ({
  createOrder: jest.fn(async ({ amount }) => ({ id: 'order_test_123', amount, currency: 'INR' })),
  verifySignature: jest.fn(({ signature }) => signature === 'valid_sig'),
}));

const request = require('supertest');
const { startTestDb, stopTestDb } = require('./setup');
const app = require('../src/app');
const User = require('../src/models/User');
const Skill = require('../src/models/Skill');
const Session = require('../src/models/Session');
const Payment = require('../src/models/Payment');
const razorpayClient = require('../src/services/razorpayClient');

beforeAll(async () => {
  await startTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  jest.clearAllMocks();
  await Payment.deleteMany({});
  await Session.deleteMany({});
  await Skill.deleteMany({});
  await User.deleteMany({});
});

async function setupPendingSession() {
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

  const skillRes = await request(app)
    .post('/api/skills')
    .set('Authorization', `Bearer ${teacherRes.body.token}`)
    .send({
      name: 'Python basics',
      category: 'Programming',
      level: 'beginner',
      basePrice: 20000,
    });

  const future = new Date(Date.now() + 48 * 60 * 60 * 1000);
  future.setUTCHours(10, 0, 0, 0);

  const sessionRes = await request(app)
    .post('/api/sessions')
    .set('Authorization', `Bearer ${learnerRes.body.token}`)
    .send({
      skillId: skillRes.body.skill._id,
      scheduledAt: future.toISOString(),
    });

  return {
    learnerToken: learnerRes.body.token,
    session: sessionRes.body.session,
  };
}

describe('Payments in test mode', () => {
  it('computes order amount on server and confirms session on valid signature', async () => {
    const { learnerToken, session } = await setupPendingSession();

    const orderRes = await request(app)
      .post('/api/payments/order')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({ sessionId: session._id, amount: 1 }); // client-supplied amount must be ignored

    expect(orderRes.status).toBe(201);
    expect(orderRes.body.orderId).toBe('order_test_123');
    expect(orderRes.body.amount).toBe(16000);
    expect(razorpayClient.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 16000 })
    );

    const verifyRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({
        orderId: 'order_test_123',
        paymentId: 'pay_test_123',
        signature: 'valid_sig',
      });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.session.status).toBe('confirmed');
    expect(verifyRes.body.session.amountPaid).toBe(16000);
    expect(verifyRes.body.payment.status).toBe('paid');
    expect(verifyRes.body.payment.signatureVerified).toBe(true);
    expect(verifyRes.body.payment.mode).toBe('test');
    expect(verifyRes.body.payment.currency).toBe('INR');
    expect(verifyRes.body.payment.commissionAmount + verifyRes.body.payment.teacherPayout).toBe(
      verifyRes.body.payment.amount
    );

    // Second verification returns 409 and creates no second payment
    const secondVerify = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({
        orderId: 'order_test_123',
        paymentId: 'pay_test_123',
        signature: 'valid_sig',
      });
    expect(secondVerify.status).toBe(409);

    const count = await Payment.countDocuments({ session: session._id });
    expect(count).toBe(1);
  });

  it('returns 422 on invalid signature and leaves session pending_payment', async () => {
    const { learnerToken, session } = await setupPendingSession();

    await request(app)
      .post('/api/payments/order')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({ sessionId: session._id });

    const verifyRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({
        orderId: 'order_test_123',
        paymentId: 'pay_test_123',
        signature: 'tampered_sig',
      });

    expect(verifyRes.status).toBe(422);
    expect(verifyRes.body.error.code).toBe('INVALID_SIGNATURE');

    const storedSession = await Session.findById(session._id);
    expect(storedSession.status).toBe('pending_payment');
    expect(storedSession.amountPaid).toBe(0);
  });
});
