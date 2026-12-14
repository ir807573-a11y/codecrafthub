const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();

// Configuration (DATA_FILE can be overridden, which our tests use)
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'courses.json');
const PORT = process.env.PORT || 5000;
const VALID_STATUSES = ['Not Started', 'In Progress', 'Completed'];

// Lets Express read JSON request bodies
app.use(express.json());

// ---------- Helper functions ----------

// Read courses from the JSON file (creates the file if missing)
function loadCourses() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2));
    return [];
  }
  const data = fs.readFileSync(DATA_FILE, 'utf8');
  return data.trim() === '' ? [] : JSON.parse(data);
}

// Write courses to the JSON file
function saveCourses(courses) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(courses, null, 2));
}

// Next ID = highest existing ID + 1 (starts at 1)
function getNextId(courses) {
  return courses.length === 0 ? 1 : Math.max(...courses.map((c) => c.id)) + 1;
}

// Check that a string is a real date in YYYY-MM-DD format
function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// Timestamp like "2026-12-14 10:30:00"
function timestamp() {
  return new Date().toISOString().replace('T', ' ').substring(0, 19);
}

// Send a consistent error response
function sendError(res, status, message) {
  return res.status(status).json({ success: false, error: message });
}

// Validate fields; returns an error message, or null if everything is fine.
// When partial = true (used for PUT) only the fields provided are checked.
function validateCourse(data, partial = false) {
  if (!partial) {
    const required = ['name', 'description', 'target_date', 'status'];
    const missing = required.filter((f) => !data[f]);
    if (missing.length > 0) return `Missing required fields: ${missing.join(', ')}`;
  }
  if (data.name !== undefined && (typeof data.name !== 'string' || !data.name.trim()))
    return 'name must be a non-empty string';
  if (data.description !== undefined && (typeof data.description !== 'string' || !data.description.trim()))
    return 'description must be a non-empty string';
  if (data.target_date !== undefined && !isValidDate(data.target_date))
    return 'target_date must be a valid date in YYYY-MM-DD format';
  if (data.status !== undefined && !VALID_STATUSES.includes(data.status))
    return `status must be one of: ${VALID_STATUSES.join(', ')}`;
  return null;
}

// ---------- Routes ----------

// GET stats (must be BEFORE /:id so "stats" isn't treated as an ID)
app.get('/api/courses/stats', (req, res) => {
  try {
    const courses = loadCourses();
    const by_status = { 'Not Started': 0, 'In Progress': 0, Completed: 0 };
    courses.forEach((c) => { by_status[c.status] += 1; });
    res.status(200).json({ success: true, total: courses.length, by_status });
  } catch (err) {
    sendError(res, 500, `Failed to compute stats: ${err.message}`);
  }
});

// GET all courses
app.get('/api/courses', (req, res) => {
  try {
    const courses = loadCourses();
    res.status(200).json({ success: true, count: courses.length, courses });
  } catch (err) {
    sendError(res, 500, `Failed to read courses: ${err.message}`);
  }
});

// GET one course
app.get('/api/courses/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return sendError(res, 400, 'Course ID must be an integer');

    const course = loadCourses().find((c) => c.id === id);
    if (!course) return sendError(res, 404, `Course with ID ${id} not found`);

    res.status(200).json({ success: true, course });
  } catch (err) {
    sendError(res, 500, `Failed to read course: ${err.message}`);
  }
});

// POST new course
app.post('/api/courses', (req, res) => {
  try {
    const data = req.body;
    if (!data || Object.keys(data).length === 0) return sendError(res, 400, 'No data provided');

    const problem = validateCourse(data);
    if (problem) return sendError(res, 400, problem);

    const courses = loadCourses();
    const newCourse = {
      id: getNextId(courses),
      name: data.name.trim(),
      description: data.description.trim(),
      target_date: data.target_date,
      status: data.status,
      created_at: timestamp(),
    };
    courses.push(newCourse);
    saveCourses(courses);

    res.status(201).json({ success: true, message: 'Course added successfully', course: newCourse });
  } catch (err) {
    sendError(res, 500, `Failed to add course: ${err.message}`);
  }
});

// PUT update course (only the fields you send are changed)
app.put('/api/courses/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return sendError(res, 400, 'Course ID must be an integer');

    const data = req.body;
    if (!data || Object.keys(data).length === 0) return sendError(res, 400, 'No data provided');

    const courses = loadCourses();
    const index = courses.findIndex((c) => c.id === id);
    if (index === -1) return sendError(res, 404, `Course with ID ${id} not found`);

    const problem = validateCourse(data, true);
    if (problem) return sendError(res, 400, problem);

    ['name', 'description', 'target_date', 'status'].forEach((field) => {
      if (data[field] !== undefined) courses[index][field] = data[field];
    });
    saveCourses(courses);

    res.status(200).json({ success: true, message: 'Course updated successfully', course: courses[index] });
  } catch (err) {
    sendError(res, 500, `Failed to update course: ${err.message}`);
  }
});

// DELETE course
app.delete('/api/courses/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return sendError(res, 400, 'Course ID must be an integer');

    const courses = loadCourses();
    const index = courses.findIndex((c) => c.id === id);
    if (index === -1) return sendError(res, 404, `Course with ID ${id} not found`);

    const [deleted] = courses.splice(index, 1);
    saveCourses(courses);

    res.status(200).json({ success: true, message: 'Course deleted successfully', deleted_course: deleted });
  } catch (err) {
    sendError(res, 500, `Failed to delete course: ${err.message}`);
  }
});

// Handles malformed JSON bodies (e.g. a missing quote in curl -d)
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return sendError(res, 400, 'Invalid JSON in request body');
  sendError(res, 500, err.message);
});

// Only start the server when run directly (so tests can import `app`)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log('='.repeat(60));
    console.log('CodeCraftHub API is starting...');
    console.log(`Data will be stored in: ${path.resolve(DATA_FILE)}`);
    console.log(`API is available at: http://localhost:${PORT}`);
    console.log('='.repeat(60));
    console.log('\nPress CTRL+C to stop the server\n');
  });
}

module.exports = app;