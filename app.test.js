const fs = require('fs');
const os = require('os');
const path = require('path');

// Use a temporary data file so tests never touch your real courses.json
const TEST_FILE = path.join(os.tmpdir(), 'courses.test.json');
process.env.DATA_FILE = TEST_FILE;

const request = require('supertest');
const app = require('./app');

const validCourse = {
  name: 'Python Basics',
  description: 'Learn Python fundamentals',
  target_date: '2026-12-31',
  status: 'Not Started',
};

beforeEach(() => fs.writeFileSync(TEST_FILE, '[]'));
afterAll(() => fs.existsSync(TEST_FILE) && fs.unlinkSync(TEST_FILE));

describe('POST /api/courses', () => {
  test('creates a course with id 1 and created_at', async () => {
    const res = await request(app).post('/api/courses').send(validCourse);
    expect(res.status).toBe(201);
    expect(res.body.course.id).toBe(1);
    expect(res.body.course.created_at).toBeDefined();
  });

  test('rejects missing fields', async () => {
    const res = await request(app).post('/api/courses').send({ name: 'Only name' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Missing required fields/);
  });

  test('rejects invalid status', async () => {
    const res = await request(app).post('/api/courses').send({ ...validCourse, status: 'Done' });
    expect(res.status).toBe(400);
  });

  test('rejects bad date format', async () => {
    const res = await request(app).post('/api/courses').send({ ...validCourse, target_date: '31-12-2026' });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/courses', () => {
  test('returns all courses', async () => {
    await request(app).post('/api/courses').send(validCourse);
    const res = await request(app).get('/api/courses');
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(1);
  });

  test('returns one course by id', async () => {
    await request(app).post('/api/courses').send(validCourse);
    const res = await request(app).get('/api/courses/1');
    expect(res.status).toBe(200);
    expect(res.body.course.name).toBe('Python Basics');
  });

  test('returns 404 for unknown id', async () => {
    const res = await request(app).get('/api/courses/99');
    expect(res.status).toBe(404);
  });

  test('returns 400 for non-numeric id', async () => {
    const res = await request(app).get('/api/courses/abc');
    expect(res.status).toBe(400);
  });
});

describe('PUT /api/courses/:id', () => {
  test('updates only the given fields', async () => {
    await request(app).post('/api/courses').send(validCourse);
    const res = await request(app).put('/api/courses/1').send({ status: 'In Progress' });
    expect(res.status).toBe(200);
    expect(res.body.course.status).toBe('In Progress');
    expect(res.body.course.name).toBe('Python Basics');
  });

  test('rejects invalid status', async () => {
    await request(app).post('/api/courses').send(validCourse);
    const res = await request(app).put('/api/courses/1').send({ status: 'Nope' });
    expect(res.status).toBe(400);
  });

  test('returns 404 for unknown id', async () => {
    const res = await request(app).put('/api/courses/99').send({ status: 'Completed' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/courses/:id', () => {
  test('deletes a course', async () => {
    await request(app).post('/api/courses').send(validCourse);
    const res = await request(app).delete('/api/courses/1');
    expect(res.status).toBe(200);
    const list = await request(app).get('/api/courses');
    expect(list.body.count).toBe(0);
  });

  test('returns 404 for unknown id', async () => {
    const res = await request(app).delete('/api/courses/99');
    expect(res.status).toBe(404);
  });
});

describe('GET /api/courses/stats', () => {
  test('counts courses by status', async () => {
    await request(app).post('/api/courses').send(validCourse);
    await request(app).post('/api/courses').send({ ...validCourse, status: 'Completed' });
    const res = await request(app).get('/api/courses/stats');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2);
    expect(res.body.by_status).toEqual({ 'Not Started': 1, 'In Progress': 0, Completed: 1 });
  });
});