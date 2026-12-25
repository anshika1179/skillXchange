const request = require('supertest');
const { startTestDb, stopTestDb } = require('./setup');
const app = require('../src/app');
const User = require('../src/models/User');
const Settings = require('../src/models/Settings');
const AuditLog = require('../src/models/AuditLog');
const Payment = require('../src/models/Payment');
const { splitPayment } = require('../src/services/commissionService');

beforeAll(async () => {
  await startTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await Promise.all([
    Payment.deleteMany({}),
    AuditLog.deleteMany({}),
    Settings.deleteMany({}),
    User.deleteMany({}),
  ]);
});

async function createAccount(email, role = 'student') {
  const res = await request(app).post('/api/auth/register').send({
    name: role === 'admin' ? 'Admin User' : 'Student User',
    email,
    password: 'password123',
  });
  if (role === 'admin') {
    await User.findByIdAndUpdate(res.body.user.id, { $set: { role: 'admin' } });
  }
  return { token: res.body.token, id: res.body.user.id };
}

describe('Admin settings, audit trail, and platform fee split', () => {
  it('returns 403 for a student on admin routes', async () => {
    const student = await createAccount('student@college.edu', 'student');

    const res = await request(app)
      .get('/api/admin/settings')
      .set('Authorization', `Bearer ${student.token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('updates settings, writes one audit row, and returns 422 on no-op patch', async () => {
    const admin = await createAccount('admin@college.edu', 'admin');

    const initial = await request(app)
      .get('/api/admin/settings')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(initial.status).toBe(200);
    expect(initial.body.settings.commissionRate).toBe(10);

    const patch = await request(app)
      .patch('/api/admin/settings')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ commissionRate: 12 });

    expect(patch.status).toBe(200);
    expect(patch.body.settings.commissionRate).toBe(12);
    expect(patch.body.auditLogId).toBeDefined();

    const audit = await request(app)
      .get('/api/admin/audit')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(audit.status).toBe(200);
    expect(audit.body.count).toBe(1);
    expect(audit.body.items[0].actorName).toBe('Admin User');
    expect(audit.body.items[0].changes).toEqual([{ field: 'commissionRate', from: 10, to: 12 }]);

    const noop = await request(app)
      .patch('/api/admin/settings')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ commissionRate: 12 });
    expect(noop.status).toBe(422);
    expect(await AuditLog.countDocuments({})).toBe(1);
  });

  it('splits commission into platformFeeAmount and reserve', () => {
    const split = splitPayment({
      amount: 20000,
      teacher: { ratingCount: 1 },
      settings: { commissionRate: 10, platformFeePercent: 40 },
    });

    expect(split.commissionAmount).toBe(2000);
    expect(split.platformFeePercent).toBe(40);
    expect(split.platformFeeAmount).toBe(800);
    expect(split.teacherPayout).toBe(18000);
    expect(split.commissionAmount - split.platformFeeAmount).toBe(1200);
  });

  it('computes admin revenue summary', async () => {
    const admin = await createAccount('admin@college.edu', 'admin');
    const res = await request(app)
      .get('/api/admin/revenue')
      .set('Authorization', `Bearer ${admin.token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      grossPaid: 0,
      commissionTotal: 0,
      platformFeeTotal: 0,
      reserveTotal: 0,
      payoutTotal: 0,
      refundTotal: 0,
      retainedTotal: 0,
      sessionsPaid: 0,
      sessionsRefunded: 0,
    });
  });
});
