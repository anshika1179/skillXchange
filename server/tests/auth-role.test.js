const request = require('supertest');
const { startTestDb, stopTestDb } = require('./setup');
const app = require('../src/app');
const User = require('../src/models/User');

beforeAll(async () => {
  await startTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await User.deleteMany({});
});

describe('Registration role selection', () => {
  it('creates an admin user when role is admin', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin-role@college.edu',
      role: 'admin',
      password: 'password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('admin');
  });

  it('defaults to student when role is omitted', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Student User',
      email: 'student-role@college.edu',
      password: 'password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('student');
  });

  it('returns 400 when role is invalid (e.g. teacher)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Bad Role',
      email: 'bad-role@college.edu',
      role: 'teacher',
      password: 'password123',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
