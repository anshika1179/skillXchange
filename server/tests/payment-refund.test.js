jest.mock('../src/services/razorpayClient', () => ({
  createOrder: jest.fn(async ({ amount }) => ({ id: 'order_test_refund', amount, currency: 'INR' })),
  verifySignature: jest.fn(() => true),
  refundPayment: jest.fn(async () => ({ id: 'rfnd_test_123' })),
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

async function setupOrder() {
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

  const orderRes = await request(app)
    .post('/api/payments/order')
    .set('Authorization', `Bearer ${learnerRes.body.token}`)
    .send({ sessionId: sessionRes.body.session._id });

  return {
    learnerToken: learnerRes.body.token,
    sessionId: sessionRes.body.session._id,
    orderId: orderRes.body.orderId,
    amount: orderRes.body.amount,
  };
}

describe('Payment verification when session is no longer confirmable', () => {
  it('refunds payment and returns 409 when session expired before verify', async () => {
    const { learnerToken, sessionId, orderId, amount } = await setupOrder();

    await Session.findByIdAndUpdate(sessionId, {
      $set: { status: 'expired', slotHeld: null },
    });

    const res = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({
        orderId,
        paymentId: 'pay_expired_1',
        signature: 'valid_sig',
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SESSION_NOT_CONFIRMABLE');

    const payment = await Payment.findOne({ orderId });
    expect(payment.status).toBe('refunded');
    expect(payment.signatureVerified).toBe(true);
    expect(payment.refundAmount).toBe(amount);
    expect(payment.commissionRate).toBe(0);
    expect(payment.commissionAmount).toBe(0);
    expect(payment.platformFeePercent).toBe(0);
    expect(payment.platformFeeAmount).toBe(0);
    expect(payment.teacherPayout).toBe(0);

    expect(razorpayClient.refundPayment).toHaveBeenCalledWith({
      paymentId: 'pay_expired_1',
      amount,
    });

    const session = await Session.findById(sessionId);
    expect(session.status).toBe('expired');
    expect(session.amountPaid).toBe(0);
  });

  it('refunds payment and returns 409 when session was cancelled before verify', async () => {
    const { learnerToken, sessionId, orderId, amount } = await setupOrder();

    await Session.findByIdAndUpdate(sessionId, {
      $set: { status: 'cancelled_by_learner', slotHeld: null },
    });

    const res = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({
        orderId,
        paymentId: 'pay_cancelled_1',
        signature: 'valid_sig',
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SESSION_NOT_CONFIRMABLE');

    const payment = await Payment.findOne({ orderId });
    expect(payment.status).toBe('refunded');
    expect(payment.refundAmount).toBe(amount);
    expect(payment.commissionAmount).toBe(0);
    expect(payment.teacherPayout).toBe(0);

    const session = await Session.findById(sessionId);
    expect(session.status).toBe('cancelled_by_learner');
    expect(session.amountPaid).toBe(0);
  });

  it('confirms a pending_payment session and saves payment as paid', async () => {
    const { learnerToken, sessionId, orderId, amount } = await setupOrder();

    const res = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({
        orderId,
        paymentId: 'pay_ok_1',
        signature: 'valid_sig',
      });

    expect(res.status).toBe(200);
    expect(res.body.session.status).toBe('confirmed');
    expect(res.body.session.amountPaid).toBe(amount);
    expect(res.body.payment.status).toBe('paid');
    expect(razorpayClient.refundPayment).not.toHaveBeenCalled();

    const session = await Session.findById(sessionId);
    expect(session.status).toBe('confirmed');
  });
});
