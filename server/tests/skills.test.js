const request = require('supertest');
const { startTestDb, stopTestDb } = require('./setup');
const app = require('../src/app');
const User = require('../src/models/User');
const Skill = require('../src/models/Skill');

beforeAll(async () => {
  await startTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await Skill.deleteMany({});
  await User.deleteMany({});
});

async function registerUser(email, name = 'Student') {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'password123',
  });
  return res.body.token;
}

describe('Skills and profile endpoints', () => {
  const validSkill = {
    name: 'Python basics',
    category: 'Programming',
    description: 'Intro to Python',
    level: 'beginner',
    basePrice: 20000,
    durationMinutes: 60,
  };

  it('normalises slug from name and prevents duplicate slug for the same owner (409)', async () => {
    const token = await registerUser('owner@college.edu');

    const first = await request(app)
      .post('/api/skills')
      .set('Authorization', `Bearer ${token}`)
      .send(validSkill);

    expect(first.status).toBe(201);
    expect(first.body.skill.slug).toBe('python-basics');

    const dup = await request(app)
      .post('/api/skills')
      .set('Authorization', `Bearer ${token}`)
      .send(validSkill);

    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('DUPLICATE_SKILL');
  });

  it('returns 403 when another user tries to PATCH a skill', async () => {
    const ownerToken = await registerUser('owner@college.edu', 'Owner');
    const otherToken = await registerUser('other@college.edu', 'Other');

    const created = await request(app)
      .post('/api/skills')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send(validSkill);

    const res = await request(app)
      .patch(`/api/skills/${created.body.skill._id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ basePrice: 15000 });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('returns 422 for basePrice: 0 and 400 for non-integer price', async () => {
    const token = await registerUser('owner@college.edu');

    const zeroRes = await request(app)
      .post('/api/skills')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validSkill, basePrice: 0 });
    expect(zeroRes.status).toBe(422);

    const floatRes = await request(app)
      .post('/api/skills')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validSkill, basePrice: 500.5 });
    expect(floatRes.status).toBe(400);
  });

  it('deactivates a skill on DELETE without removing it from the database', async () => {
    const token = await registerUser('owner@college.edu');
    const created = await request(app)
      .post('/api/skills')
      .set('Authorization', `Bearer ${token}`)
      .send(validSkill);

    const delRes = await request(app)
      .delete(`/api/skills/${created.body.skill._id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(delRes.status).toBe(200);
    expect(delRes.body.skill.isActive).toBe(false);

    const inDb = await Skill.findById(created.body.skill._id);
    expect(inDb).not.toBeNull();
    expect(inDb.isActive).toBe(false);
  });

  it('normalises learnTags on PATCH /api/users/me', async () => {
    const token = await registerUser('learner@college.edu');

    const res = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ learnTags: [' Figma ', 'python'] });

    expect(res.status).toBe(200);
    expect(res.body.user.learnTags).toEqual(['figma', 'python']);
  });
});
