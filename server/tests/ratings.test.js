const request = require('supertest');
const { startTestDb, stopTestDb } = require('./setup');
const app = require('../src/app');
const User = require('../src/models/User');
const Skill = require('../src/models/Skill');
const Session = require('../src/models/Session');
const Rating = require('../src/models/Rating');
const Discount = require('../src/models/Discount');

beforeAll(async () => {
  await startTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await Discount.deleteMany({});
  await Rating.deleteMany({});
  await Session.deleteMany({});
  await Skill.deleteMany({});
  await User.deleteMany({});
});

async function createCompletedSession({ attended = true } = {}) {
  const teacherRes = await request(app).post('/api/auth/register').send({
    name: 'Teacher',
    email: `teacher-${Date.now()}@college.edu`,
    password: 'password123',
  });
  const learnerRes = await request(app).post('/api/auth/register').send({
    name: 'Learner',
    email: `learner-${Date.now()}@college.edu`,
    password: 'password123',
  });

  const skill = await Skill.create({
    owner: teacherRes.body.user.id,
    name: 'Python basics',
    category: 'Programming',
    level: 'beginner',
    basePrice: 20000,
  });

  const session = await Session.create({
    teacher: teacherRes.body.user.id,
    learner: learnerRes.body.user.id,
    skill: skill._id,
    scheduledAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    durationMinutes: 60,
    status: attended ? 'completed' : 'confirmed',
    learnerAttended: attended,
    basePrice: 20000,
    amountPaid: 20000,
    slotHeld: null,
  });

  return {
    teacherId: teacherRes.body.user.id,
    teacherToken: teacherRes.body.token,
    learnerToken: learnerRes.body.token,
    session,
  };
}

describe('Ratings and discounts', () => {
  it('returns 403 when rating an unattended session or another learner session', async () => {
    const { teacherToken, learnerToken, session } = await createCompletedSession({ attended: false });

    const unattended = await request(app)
      .post(`/api/sessions/${session._id}/rating`)
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({ score: 5 });
    expect(unattended.status).toBe(403);

    const other = await request(app)
      .post(`/api/sessions/${session._id}/rating`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ score: 5 });
    expect(other.status).toBe(403);
  });

  it('recalculates teacher average, issues one discount, and rejects duplicate rating with 409', async () => {
    const { teacherId, learnerToken, session } = await createCompletedSession({ attended: true });

    const first = await request(app)
      .post(`/api/sessions/${session._id}/rating`)
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({ score: 5, comment: 'Great session!' });

    expect(first.status).toBe(201);
    expect(first.body.teacher.ratingAvg).toBe(5);
    expect(first.body.teacher.ratingCount).toBe(1);
    expect(first.body.discount.percent).toBe(5);

    const dup = await request(app)
      .post(`/api/sessions/${session._id}/rating`)
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({ score: 4 });
    expect(dup.status).toBe(409);

    const discountCount = await Discount.countDocuments({ fromRating: first.body.rating._id });
    expect(discountCount).toBe(1);
    expect(teacherId).toBeDefined();
  });
});
