const request = require('supertest');
const { startTestDb, stopTestDb } = require('./setup');
const app = require('../src/app');
const User = require('../src/models/User');
const Skill = require('../src/models/Skill');
const Session = require('../src/models/Session');

beforeAll(async () => {
  await startTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await Session.deleteMany({});
  await Skill.deleteMany({});
  await User.deleteMany({});
});

describe('Privacy hardening and rate limiting', () => {
  it('never exposes email or passwordHash on public teacher profile or session detail', async () => {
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

    const teacherId = teacherRes.body.user.id;
    const pubRes = await request(app)
      .get(`/api/users/${teacherId}/public`)
      .set('Authorization', `Bearer ${learnerRes.body.token}`);

    expect(pubRes.status).toBe(200);
    expect(pubRes.body.user.email).toBeUndefined();
    expect(pubRes.body.user.passwordHash).toBeUndefined();
    expect(JSON.stringify(pubRes.body)).not.toContain('passwordHash');

    const skill = await Skill.create({
      owner: teacherId,
      name: 'Python',
      category: 'Programming',
      level: 'beginner',
      basePrice: 20000,
    });

    const future = new Date(Date.now() + 48 * 60 * 60 * 1000);
    future.setUTCHours(10, 0, 0, 0);

    const bookRes = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${learnerRes.body.token}`)
      .send({ skillId: skill._id.toString(), scheduledAt: future.toISOString() });

    const detailRes = await request(app)
      .get(`/api/sessions/${bookRes.body.session._id}`)
      .set('Authorization', `Bearer ${teacherRes.body.token}`);

    expect(detailRes.status).toBe(200);
    expect(detailRes.body.learner.email).toBeUndefined();
    expect(detailRes.body.learner.passwordHash).toBeUndefined();
    expect(JSON.stringify(detailRes.body)).not.toContain('passwordHash');
  });

  it('returns friendly 409 on duplicate registration and never exposes stack traces', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'User',
      email: 'dup@college.edu',
      password: 'password123',
    });

    const dup = await request(app).post('/api/auth/register').send({
      name: 'User',
      email: 'dup@college.edu',
      password: 'password123',
    });

    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('EMAIL_EXISTS');
    expect(dup.body.error.stack).toBeUndefined();
    expect(dup.body.error.message).not.toContain('E11000');
  });

  it('rate limits login attempts after 10 requests with 429', async () => {
    for (let i = 0; i < 10; i += 1) {
      await request(app).post('/api/auth/login').send({
        email: 'nobody@college.edu',
        password: 'wrong',
      });
    }

    const eleventh = await request(app).post('/api/auth/login').send({
      email: 'nobody@college.edu',
      password: 'wrong',
    });

    expect(eleventh.status).toBe(429);
    expect(eleventh.body.error.code).toBe('RATE_LIMITED');
  });
});
