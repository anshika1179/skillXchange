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

describe('POST /api/sessions/:id/reschedule', () => {
  it('lets the learner reschedule a confirmed session and keeps amountPaid unchanged', async () => {
    const teacher = await registerUser('teacher@college.edu', 'Teacher');
    const learner = await registerUser('learner@college.edu', 'Learner');

    const skill = await Skill.create({
      owner: teacher.user.id,
      name: 'Python basics',
      category: 'Programming',
      level: 'beginner',
      basePrice: 20000,
    });

    const oldSlot = futureSlotIso(2, 10);
    const newSlot = futureSlotIso(3, 12);

    const session = await Session.create({
      teacher: teacher.user.id,
      learner: learner.user.id,
      skill: skill._id,
      scheduledAt: new Date(oldSlot),
      durationMinutes: 60,
      status: 'confirmed',
      basePrice: 20000,
      amountPaid: 16000,
      slotHeld: true,
    });

    const res = await request(app)
      .post(`/api/sessions/${session._id}/reschedule`)
      .set('Authorization', `Bearer ${learner.token}`)
      .send({ scheduledAt: newSlot });

    expect(res.status).toBe(200);
    expect(new Date(res.body.session.scheduledAt).toISOString()).toBe(newSlot);
    expect(res.body.session.amountPaid).toBe(16000);
    expect(res.body.session.status).toBe('confirmed');
  });

  it('returns 403 when a non-learner tries to reschedule', async () => {
    const teacher = await registerUser('teacher@college.edu', 'Teacher');
    const learner = await registerUser('learner@college.edu', 'Learner');

    const skill = await Skill.create({
      owner: teacher.user.id,
      name: 'Python basics',
      category: 'Programming',
      level: 'beginner',
      basePrice: 20000,
    });

    const session = await Session.create({
      teacher: teacher.user.id,
      learner: learner.user.id,
      skill: skill._id,
      scheduledAt: new Date(futureSlotIso(2, 10)),
      durationMinutes: 60,
      status: 'confirmed',
      basePrice: 20000,
      amountPaid: 16000,
      slotHeld: true,
    });

    const res = await request(app)
      .post(`/api/sessions/${session._id}/reschedule`)
      .set('Authorization', `Bearer ${teacher.token}`)
      .send({ scheduledAt: futureSlotIso(3, 12) });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('returns 409 when rescheduling a pending_payment session', async () => {
    const teacher = await registerUser('teacher@college.edu', 'Teacher');
    const learner = await registerUser('learner@college.edu', 'Learner');

    const skill = await Skill.create({
      owner: teacher.user.id,
      name: 'Python basics',
      category: 'Programming',
      level: 'beginner',
      basePrice: 20000,
    });

    const session = await Session.create({
      teacher: teacher.user.id,
      learner: learner.user.id,
      skill: skill._id,
      scheduledAt: new Date(futureSlotIso(2, 10)),
      durationMinutes: 60,
      status: 'pending_payment',
      basePrice: 20000,
      slotHeld: true,
    });

    const res = await request(app)
      .post(`/api/sessions/${session._id}/reschedule`)
      .set('Authorization', `Bearer ${learner.token}`)
      .send({ scheduledAt: futureSlotIso(3, 12) });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INVALID_STATE');
  });

  it('returns 409 when the target slot is already taken', async () => {
    const teacher = await registerUser('teacher@college.edu', 'Teacher');
    const learner1 = await registerUser('learner1@college.edu', 'Learner 1');
    const learner2 = await registerUser('learner2@college.edu', 'Learner 2');

    const skill = await Skill.create({
      owner: teacher.user.id,
      name: 'Python basics',
      category: 'Programming',
      level: 'beginner',
      basePrice: 20000,
    });

    const takenSlot = futureSlotIso(3, 12);

    await Session.create({
      teacher: teacher.user.id,
      learner: learner2.user.id,
      skill: skill._id,
      scheduledAt: new Date(takenSlot),
      durationMinutes: 60,
      status: 'confirmed',
      basePrice: 20000,
      amountPaid: 16000,
      slotHeld: true,
    });

    const session1 = await Session.create({
      teacher: teacher.user.id,
      learner: learner1.user.id,
      skill: skill._id,
      scheduledAt: new Date(futureSlotIso(2, 10)),
      durationMinutes: 60,
      status: 'confirmed',
      basePrice: 20000,
      amountPaid: 16000,
      slotHeld: true,
    });

    const res = await request(app)
      .post(`/api/sessions/${session1._id}/reschedule`)
      .set('Authorization', `Bearer ${learner1.token}`)
      .send({ scheduledAt: takenSlot });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SLOT_TAKEN');
  });

  it('returns 422 when scheduledAt is in the past', async () => {
    const teacher = await registerUser('teacher@college.edu', 'Teacher');
    const learner = await registerUser('learner@college.edu', 'Learner');

    const skill = await Skill.create({
      owner: teacher.user.id,
      name: 'Python basics',
      category: 'Programming',
      level: 'beginner',
      basePrice: 20000,
    });

    const session = await Session.create({
      teacher: teacher.user.id,
      learner: learner.user.id,
      skill: skill._id,
      scheduledAt: new Date(futureSlotIso(2, 10)),
      durationMinutes: 60,
      status: 'confirmed',
      basePrice: 20000,
      amountPaid: 16000,
      slotHeld: true,
    });

    const pastIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const res = await request(app)
      .post(`/api/sessions/${session._id}/reschedule`)
      .set('Authorization', `Bearer ${learner.token}`)
      .send({ scheduledAt: pastIso });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('PAST_SLOT');
  });
});
