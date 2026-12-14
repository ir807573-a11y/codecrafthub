# CodeCraftHub

A simple REST API to track your personal learning goals and courses, built with Node.js and Express. Data is stored in a JSON file, so no database is needed.

## Features

- Full CRUD operations for courses
- JSON file storage (`courses.json`, created automatically)
- Input validation (required fields, `YYYY-MM-DD` dates, allowed statuses)
- Consistent error handling with proper HTTP status codes
- Statistics endpoint (courses by status)
- Automated tests with Jest and Supertest

## Installation

1. Clone or download this project.
2. Install dependencies:

```bash
npm install
```

## Running the application

```bash
npm start
```

The API runs at `http://localhost:5000`.

For auto-restart during development: `npm run dev`

## Running the tests

```bash
npm test
```

## Course object

| Field | Description |
|---|---|
| `id` | Auto-generated, starts at 1 |
| `name` | Required |
| `description` | Required |
| `target_date` | Required, format `YYYY-MM-DD` |
| `status` | Required: `Not Started`, `In Progress` or `Completed` |
| `created_at` | Auto-generated timestamp |

## API endpoints

### 1. Add a course
`POST /api/courses`

```bash
curl -X POST http://localhost:5000/api/courses \
  -H "Content-Type: application/json" \
  -d '{"name":"Python Basics","description":"Learn Python fundamentals","target_date":"2026-12-31","status":"Not Started"}'
```

Response (201):
```json
{
  "success": true,
  "message": "Course added successfully",
  "course": {
    "id": 1,
    "name": "Python Basics",
    "description": "Learn Python fundamentals",
    "target_date": "2026-12-31",
    "status": "Not Started",
    "created_at": "2026-12-14 10:30:00"
  }
}
```

### 2. Get all courses
`GET /api/courses`

```bash
curl http://localhost:5000/api/courses
```

### 3. Get a specific course
`GET /api/courses/<id>`

```bash
curl http://localhost:5000/api/courses/1
```

### 4. Update a course
`PUT /api/courses/<id>` (all fields optional; only the fields you send are changed)

```bash
curl -X PUT http://localhost:5000/api/courses/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"In Progress"}'
```

### 5. Delete a course
`DELETE /api/courses/<id>`

```bash
curl -X DELETE http://localhost:5000/api/courses/1
```

### 6. Course statistics
`GET /api/courses/stats`

Response (200):
```json
{
  "success": true,
  "total": 3,
  "by_status": { "Not Started": 1, "In Progress": 1, "Completed": 1 }
}
```

## Error responses

All errors use this format:

```json
{ "success": false, "error": "Description of the problem" }
```

| Status | Meaning |
|---|---|
| 400 | Missing or invalid fields, invalid ID, or malformed JSON |
| 404 | Course not found |
| 500 | File read/write or other server error |

## Troubleshooting

**"Cannot find module 'express'"**
Run `npm install`.

**"Port already in use" (EADDRINUSE)**
Stop whatever is using port 5000, or start on another port. In Git Bash: `PORT=5001 npm start`. In PowerShell: `$env:PORT=5001; npm start`.

**Invalid JSON error from curl**
Check your quotes. On Windows PowerShell, use `curl.exe` and escape inner double quotes (`\"`).

**courses.json is corrupted**
Delete it. The app recreates it on the next request.

## Project structure

```
codecrafthub/
├── app.js           # Main Express application
├── app.test.js      # Automated tests
├── courses.json     # Data storage (auto-created)
├── package.json     # Dependencies and scripts
├── .gitignore
└── README.md
```