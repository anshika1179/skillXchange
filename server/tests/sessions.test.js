const request = require('supertest');
const { startTestDb, stopTestDb } = require('./setup');
const app = require('../src/app');
const User = require('../src/models/User');
const Skill = require('../src/models/Skill');
const Session = require('../src/models/Session');
const { zonedDateTimeToUtc } = require('../src/utils/time');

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

async function registerUser(email, name = 'Student') {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'password123',
  });
  return { token: res.body.token, user: res.body.user };
}

function futureSlotIso(daysAhead = 2, hour = 10) {
  const d = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  d.setUTCHours(hour, 0, 0, 0);
  return d.toISOString();
}

describe('Sessions and booking', () => {
  it('returns 403 when booking your own skill', async () => {
    const teacher = await registerUser('teacher@college.edu', 'Teacher');
    const skillRes = await request(app)
      .post('/api/skills')
      .set('Authorization', `Bearer ${teacher.token}`)
      .send({
        name: 'Python basics',
        category: 'Programming',
        level: 'beginner',
        basePrice: 20000,
      });

    const res = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${teacher.token}`)
      .send({
        skillId: skillRes.body.skill._id,
        scheduledAt: futureSlotIso(),
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('returns 422 when scheduledAt is in the past', async () => {
    const teacher = await registerUser('teacher@college.edu', 'Teacher');
    const learner = await registerUser('learner@college.edu', 'Learner');

    const skillRes = await request(app)
      .post('/api/skills')
      .set('Authorization', `Bearer ${teacher.token}`)
      .send({
        name: 'Python basics',
        category: 'Programming',
        level: 'beginner',
        basePrice: 20000,
      });

    const pastIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const res = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${learner.token}`)
      .send({
        skillId: skillRes.body.skill._id,
        scheduledAt: pastIso,
      });

    expect(res.status).toBe(422);
  });

  it('copies basePrice and boostApplied at creation and survives a later skill edit', async () => {
    const teacher = await registerUser('teacher@college.edu', 'Teacher');
    const learner = await registerUser('learner@college.edu', 'Learner');

    const skillRes = await request(app)
      .post('/api/skills')
      .set('Authorization', `Bearer ${teacher.token}`)
      .send({
        name: 'Python basics',
        category: 'Programming',
        level: 'beginner',
        basePrice: 20000,
      });

    const bookRes = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${learner.token}`)
      .send({
        skillId: skillRes.body.skill._id,
        scheduledAt: futureSlotIso(),
      });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.session.status).toBe('pending_payment');
    expect(bookRes.body.session.basePrice).toBe(20000);
    expect(bookRes.body.session.boostApplied).toBe(4000);

    // Edit skill price later
    await request(app)
      .patch(`/api/skills/${skillRes.body.skill._id}`)
      .set('Authorization', `Bearer ${teacher.token}`)
      .send({ basePrice: 30000 });

    const detailRes = await request(app)
      .get(`/api/sessions/${bookRes.body.session._id}`)
      .set('Authorization', `Bearer ${learner.token}`);

    expect(detailRes.status).toBe(200);
    expect(detailRes.body.session.basePrice).toBe(20000);
    expect(detailRes.body.session.boostApplied).toBe(4000);
  });

  it('returns 409 on double booking the same slot', async () => {
    const teacher = await registerUser('teacher@college.edu', 'Teacher');
    const learner1 = await registerUser('learner1@college.edu', 'Learner 1');
    const learner2 = await registerUser('learner2@college.edu', 'Learner 2');

    const skillRes = await request(app)
      .post('/api/skills')
      .set('Authorization', `Bearer ${teacher.token}`)
      .send({
        name: 'Python basics',
        category: 'Programming',
        level: 'beginner',
        basePrice: 20000,
      });

    const slot = futureSlotIso();

    const first = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${learner1.token}`)
      .send({ skillId: skillRes.body.skill._id, scheduledAt: slot });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${learner2.token}`)
      .send({ skillId: skillRes.body.skill._id, scheduledAt: slot });
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('SLOT_TAKEN');
  });

  it('builds 09:00 IST as 03:30 UTC on that date', () => {
    const utc = zonedDateTimeToUtc('2026-12-20', 9, 'Asia/Kolkata');
    expect(utc.toISOString()).toBe('2026-12-20T03:30:00.000Z');
  });
});
