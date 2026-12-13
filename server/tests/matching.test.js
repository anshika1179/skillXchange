const request = require('supertest');
const { startTestDb, stopTestDb } = require('./setup');
const app = require('../src/app');
const User = require('../src/models/User');
const Skill = require('../src/models/Skill');
const { priceForSkill } = require('../src/services/pricingService');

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
  return { token: res.body.token, user: res.body.user };
}

describe('Search, matching, and boost pricing', () => {
  it('performs case-insensitive search and excludes teacher email', async () => {
    const teacher = await registerUser('teacher@college.edu', 'Teacher One');
    const learner = await registerUser('learner@college.edu', 'Learner One');

    await request(app)
      .post('/api/skills')
      .set('Authorization', `Bearer ${teacher.token}`)
      .send({
        name: 'Python basics',
        category: 'Programming',
        level: 'beginner',
        basePrice: 20000,
      });

    const lower = await request(app)
      .get('/api/skills?q=python')
      .set('Authorization', `Bearer ${learner.token}`);
    const upper = await request(app)
      .get('/api/skills?q=PYTHON')
      .set('Authorization', `Bearer ${learner.token}`);

    expect(lower.status).toBe(200);
    expect(lower.body.count).toBe(1);
    expect(upper.body.count).toBe(1);
    expect(lower.body.items[0].skill.name).toBe('Python basics');
    expect(lower.body.items[0].teacher.email).toBeUndefined();
    expect(lower.body.items[0].price.effectivePrice).toBe(16000);
    expect(lower.body.items[0].price.isNewTeacher).toBe(true);
  });

  it('excludes own skills and inactive skills from matches and search', async () => {
    const teacher = await registerUser('teacher@college.edu', 'Teacher');
    const learner = await registerUser('learner@college.edu', 'Learner');

    await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${learner.token}`)
      .send({ learnTags: ['figma'] });

    // Learner's own figma skill (should be excluded from learner's matches)
    await request(app)
      .post('/api/skills')
      .set('Authorization', `Bearer ${learner.token}`)
      .send({
        name: 'Figma for beginners',
        category: 'Design',
        level: 'beginner',
        basePrice: 15000,
      });

    // Teacher's active figma skill
    const teacherSkill = await request(app)
      .post('/api/skills')
      .set('Authorization', `Bearer ${teacher.token}`)
      .send({
        name: 'Figma prototyping',
        category: 'Design',
        level: 'intermediate',
        basePrice: 20000,
      });

    const matchesBefore = await request(app)
      .get('/api/skills/matches')
      .set('Authorization', `Bearer ${learner.token}`);
    expect(matchesBefore.status).toBe(200);
    expect(matchesBefore.body.count).toBe(1);
    expect(matchesBefore.body.items[0].skill._id).toBe(teacherSkill.body.skill._id);

    // Deactivate teacher's skill
    await request(app)
      .delete(`/api/skills/${teacherSkill.body.skill._id}`)
      .set('Authorization', `Bearer ${teacher.token}`);

    const matchesAfter = await request(app)
      .get('/api/skills/matches')
      .set('Authorization', `Bearer ${learner.token}`);
    expect(matchesAfter.body.count).toBe(0);

    const searchAfter = await request(app)
      .get('/api/skills?q=prototyping')
      .set('Authorization', `Bearer ${learner.token}`);
    expect(searchAfter.body.count).toBe(0);
  });

  it('computes 20% boost only when teacher.ratingCount === 0', () => {
    const skill = { basePrice: 20000 };

    const unrated = priceForSkill(skill, { ratingCount: 0 });
    expect(unrated.effectivePrice).toBe(16000);
    expect(unrated.isNewTeacher).toBe(true);

    const rated = priceForSkill(skill, { ratingCount: 1 });
    expect(rated.effectivePrice).toBe(20000);
    expect(rated.isNewTeacher).toBe(false);
  });
});
