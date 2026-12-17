# Student Management System — REST API

A production-ready backend API to manage student records with **authentication**, **JWT**,
**role-based authorization** (admin / student), full **CRUD**, plus **search, filtering and sorting**.

Built with **Node.js + Express + MongoDB (Mongoose)**.

> Assignment coverage: every functional requirement of "Assignment 1: Student Management System"
> is implemented and verified by an automated test suite (`npm test`, 41 checks).

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Project structure](#project-structure)
4. [Quick start (step by step)](#quick-start-step-by-step)
5. [Environment variables](#environment-variables)
6. [API reference with examples](#api-reference-with-examples)
7. [Roles & permissions](#roles--permissions)
8. [Running the automated tests](#running-the-automated-tests)
9. [Deploying to production (Render + MongoDB Atlas)](#deploying-to-production-render--mongodb-atlas)
10. [Other deploy options (Docker, Railway, VPS)](#other-deploy-options)
11. [Production checklist](#production-checklist)
12. [Assignment requirement → implementation map](#assignment-requirement--implementation-map)

---

## Features

- **User authentication**
  - Register and log in with email + password
  - Passwords hashed with **bcrypt** (10 salt rounds, via `bcryptjs` — the pure-JS implementation of the same bcrypt algorithm, so it installs cleanly on Windows/macOS/Linux without build tools; see [Production checklist](#production-checklist) to swap in the native `bcrypt` package if your course requires it)
  - **JWT** returned after successful login (`jsonwebtoken`, signed with `HS256`)
  - `protect` middleware guards every route that needs a logged-in user
- **Student management**
  - Create a student with `name, email, age, marks, city, department`
  - List all students / get one student by id
  - Update a student (partial updates allowed)
  - Delete a student
- **Search, filtering & sorting** (query params, combinable)
  - `?city=Delhi` and `?department=CSE` (case-insensitive)
  - `?marksGreaterThan=80` — marks strictly greater than a value
  - `?minAge=18&maxAge=25` — students within an age range
  - `?sortBy=marks&order=asc|desc` — sort by marks (also `name`, `age`, `createdAt`)
- **Role-based authorization**
  - **admin** → create, update, delete student records
  - **student** → view records only; write attempts get `403 Forbidden`

## Tech stack

| Layer     | Technology                        |
| --------- | --------------------------------- |
| Runtime   | Node.js 18+ (tested on Node 20/24)|
| Framework | Express 4                         |
| Database  | MongoDB + Mongoose 8              |
| Auth      | bcryptjs + jsonwebtoken (JWT)     |
| Config    | dotenv                            |
| Extras    | cors, morgan, Docker, docker-compose |

## Project structure

```
student-management-api/
├── server.js                  # App entry point (Express app + graceful shutdown)
├── seed.js                    # Loads demo accounts + 10 sample students
├── test-api.js                # Automated end-to-end test suite (41 checks)
├── scripts/
│   └── dev-memory.js          # "npm run dev:memory" — runs the API on an in-memory MongoDB
├── config/
│   ├── config.js              # Loads .env and validates critical values
│   └── db.js                  # MongoDB connection helper
├── models/
│   ├── User.js                # Auth accounts (bcrypt pre-save hook, roles)
│   └── Student.js             # Student records schema
├── middleware/
│   ├── auth.js                # protect (verify JWT) + adminOnly (role check)
│   └── errorHandler.js        # Central JSON error handling (400/401/403/404/500)
├── controllers/
│   ├── authController.js      # register / login / me
│   └── studentController.js   # CRUD + search + filtering + sorting
├── routes/
│   ├── authRoutes.js          # /api/auth/*
│   └── studentRoutes.js       # /api/students/*  (protected + adminOnly)
├── utils/
│   └── generateToken.js       # JWT signing helper
├── .env                       # Your local configuration (already filled in)
├── .env.example               # Template for configuration
├── Dockerfile                 # Production container image
├── docker-compose.yml         # API + MongoDB in one command
├── Procfile                   # For Render/Railway-style deploys
└── package.json
```

---

## Quick start (step by step)

You need **Node.js 18 or newer** — check with `node -v` (get it from <https://nodejs.org>).
You do **not** need to install MongoDB for the quick demo (Step 3 covers both ways).

**Step 1 — install dependencies**

```bash
cd student-management-api
npm install
```

**Step 2 — configuration**

The project ships with a working `.env`. If you want your own values:

```bash
cp .env.example .env
# then edit .env (see "Environment variables" below)
```

**Step 3 — start the API** (choose ONE of the three options)

**Option A — instant demo, no MongoDB install (recommended for trying it out):**

```bash
npm run dev:memory
```

Runs the API against a real MongoDB in RAM (`mongodb-memory-server`).
First run downloads the mongod binary once (~70 MB), then the API is up on
<http://localhost:5000>. Data is wiped when you stop it.

**Option B — with your own MongoDB (local install or Atlas):**

```bash
# make sure MONGODB_URI in .env points to your database, then:
npm start          # or: npm run dev   (auto-restart on file changes)
```

Local MongoDB installers: <https://www.mongodb.com/docs/manual/administration/install-community/>
Free cloud database (no install): <https://www.mongodb.com/cloud/atlas/register> —
create a free M0 cluster, click *Connect → Drivers*, copy the connection string into
`MONGODB_URI` in `.env`.

**Option C — Docker (runs API + MongoDB together):**

```bash
docker compose up --build
```

**Step 4 — load demo data (any of the three options)**

```bash
npm run seed
```

Creates these accounts (change them for anything real — see the production checklist):

| Role    | Email               | Password     |
| ------- | ------------------- | ------------ |
| admin   | `admin@school.edu`  | `Admin@123`  |
| student | `student@school.edu`| `Student@123`|

plus 10 sample students.

**Step 5 — verify it works**

```bash
curl http://localhost:5000/api/health
# {"success":true,"status":"ok",...}

npm test          # 41 automated checks against the running API
```

Then try it yourself (see the [API reference](#api-reference-with-examples) below for
copy-paste requests). That's it — the API is running.

---

## Environment variables

Defined in `.env` (loaded with `dotenv`):

| Variable         | Required | Default                                              | Description                                       |
| ---------------- | -------- | ---------------------------------------------------- | ------------------------------------------------- |
| `PORT`           | no       | `5000`                                               | HTTP port                                          |
| `MONGODB_URI`    | no       | `mongodb://127.0.0.1:27017/student_management_db`    | Local Mongo, Atlas URI or `mongodb://mongo:27017/…`|
| `JWT_SECRET`     | **yes**  | —                                                    | Long random string used to sign tokens. Generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | no       | `1d`                                                 | Token lifetime (`30m`, `1h`, `7d`, …)             |

The server refuses to start without `JWT_SECRET` and requires ≥ 32 characters in production.

## API reference with examples

Base URL (local): `http://localhost:5000`
Authenticated requests must send the header:

```
Authorization: Bearer <token>
```

### Auth endpoints

| Method | Endpoint          | Access            | Body                                        |
| ------ | ----------------- | ----------------- | ------------------------------------------- |
| POST   | `/api/auth/register` | public         | `{ "name", "email", "password", "role"? }` — role: `admin` or `student` (default `student`) |
| POST   | `/api/auth/login`    | public         | `{ "email", "password" }`                   |
| GET    | `/api/auth/me`       | logged in      | —                                           |

**Register:**

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Neha","email":"neha@example.com","password":"secret123"}'
```

Response `201 Created`:

```json
{
  "success": true,
  "message": "User registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { "id": "663f...", "name": "Neha", "email": "neha@example.com", "role": "student" }
}
```

**Login:**

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@school.edu","password":"Admin@123"}'
```

Response `200 OK` — same shape as register, with your JWT in `token`.

### Student endpoints

| Method | Endpoint           | Access               | Purpose                          |
| ------ | ------------------ | -------------------- | -------------------------------- |
| POST   | `/api/students`    | **admin only**       | Add a student                    |
| GET    | `/api/students`    | any logged-in user   | All students + search/filter/sort|
| GET    | `/api/students/:id`| any logged-in user   | One student by ID                |
| PUT    | `/api/students/:id`| **admin only**       | Update a student                 |
| DELETE | `/api/students/:id`| **admin only**       | Delete a student                 |

**Add a student (admin):**

```bash
curl -X POST http://localhost:5000/api/students \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -d '{"name":"Ravi Kumar","email":"ravi@school.edu","age":21,"marks":87.5,"city":"Delhi","department":"CSE"}'
```

Response `201 Created`:

```json
{
  "success": true,
  "message": "Student created successfully",
  "data": {
    "_id": "664a...",
    "name": "Ravi Kumar",
    "email": "ravi@school.edu",
    "age": 21,
    "marks": 87.5,
    "city": "Delhi",
    "department": "CSE",
    "createdAt": "2026-12-16T10:20:30.400Z",
    "updatedAt": "2026-12-16T10:20:30.400Z"
  }
}
```

Validation: `age` 5–120, `marks` 0–1000, unique email, all six fields required.

**Search, filtering & sorting — optional query parameters on `GET /api/students`:**

| Parameter           | Example                        | Meaning                                     |
| ------------------- | ------------------------------ | ------------------------------------------- |
| `city`              | `?city=Delhi`                  | Students of that city (case-insensitive)    |
| `department`        | `?department=CSE`             | Students of that department                 |
| `marksGreaterThan` | `?marksGreaterThan=80`        | Marks **>** 80                              |
| `minAge` / `maxAge` | `?minAge=18&maxAge=25`         | Age within the range (each works alone)    |
| `sortBy`            | `?sortBy=marks`               | Sort by `marks`, `name`, `age` or `createdAt` |
| `order`             | `?order=desc`                  | `asc` (default) or `desc`                   |

All parameters can be combined, e.g. "Delhi CSE students over 80 marks, oldest to youngest":

```bash
curl "http://localhost:5000/api/students?city=Delhi&department=CSE&marksGreaterThan=80&minAge=18&maxAge=25&sortBy=marks&order=desc" \
  -H "Authorization: Bearer <TOKEN>"
```

Response `200 OK`:

```json
{
  "success": true,
  "count": 2,
  "data": [ { "_id": "…", "name": "…", "marks": 92, "…": "…" } ]
}
```

**Get / update / delete one student:**

```bash
# one student
curl http://localhost:5000/api/students/664a1b2c3d4e5f6a7b8c9d0e \
  -H "Authorization: Bearer <TOKEN>"

# update (admin) — send only the fields you want to change
curl -X PUT http://localhost:5000/api/students/664a1b2c3d4e5f6a7b8c9d0e \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -d '{"marks": 91, "city": "Jaipur"}'

# delete (admin)
curl -X DELETE http://localhost:5000/api/students/664a1b2c3d4e5f6a7b8c9d0e \
  -H "Authorization: Bearer <ADMIN_TOKEN>"
```

### Status codes

| Code | When                                                  |
| ---- | ----------------------------------------------------- |
| 200  | Successful read / update / delete                     |
| 201  | Resource created                                      |
| 400  | Validation error, duplicate email, bad id/params       |
| 401  | Missing/invalid/expired token, wrong email or password |
| 403  | Logged in but not admin (on write endpoints)          |
| 404  | Student not found, unknown route                      |
| 500  | Unexpected server error (details logged server-side)  |

Errors always have the shape `{"success": false, "message": "…"}`.

## Roles & permissions

| Action                     | admin | student |
| -------------------------- | ----- | ------- |
| Register / login           | ✅    | ✅      |
| List students (GET all)    | ✅    | ✅      |
| Get one student (GET :id)  | ✅    | ✅      |
| Add student (POST)          | ✅    | ❌ 403  |
| Update student (PUT)        | ✅    | ❌ 403  |
| Delete student (DELETE)    | ✅    | ❌ 403  |

How it works: `routes/studentRoutes.js` applies the `protect` middleware to **all**
student routes (validates the JWT and loads `req.user`), then adds `adminOnly` to
the three write routes. Tokens carry `id` + `role`, and the middleware re-checks the
user in the database, so deleting a user invalidates their tokens immediately.

## Running the automated tests

The test suite (`test-api.js`) exercises **every requirement**: registration, login,
JWT protection, all CRUD, role rules (401/403), every filter and the sorting.
It only uses Node's built-in `fetch` — no extra dependencies.

```bash
# terminal 1 — start the API (any mode)
npm run dev:memory

# terminal 2 — run the tests
npm test

# against a deployed server:
BASE_URL=https://your-app.onrender.com npm test
```

Expected final line: `RESULT: 41 passed, 0 failed` → `ALL CHECKS PASSED`.

---

## Deploying to production (Render + MongoDB Atlas)

This is the free, simplest real deployment. Total time ≈ 15 minutes.

**Part 1 — put the code on GitHub**

```bash
cd student-management-api
git init
git add .
git commit -m "Student Management API"
```

Create a repository at <https://github.com/new> (name it e.g. `student-management-api`),
then:

```bash
git remote add origin https://github.com/<your-username>/student-management-api.git
git branch -M main
git push -u origin main
```

> `.env` is git-ignored, so your secret is not pushed — you will set the
> configuration on the platform in Part 3.

**Part 2 — create a free MongoDB Atlas database**

1. Sign up / log in at <https://cloud.mongodb.com> and click **Create** (deploy a database).
2. Choose the **M0 Free** tier, pick a region near you, **Create Deployment**.
3. Create a database user (e.g. `admin`) with a strong password — save both.
4. Under **Network Access → Add IP Address**, allow access from anywhere (`0.0.0.0/0`)
   (required for Render), or Render's IPs if you prefer.
5. Click **Connect → Drivers**, copy the connection string. It looks like:
   `mongodb+srv://admin:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
   Replace `<password>` with the real password (URL-encode special characters!) and
   append the database name: `…mongodb.net/student_management_db?retryWrites=true…`

**Part 3 — deploy the API on Render**

1. Go to <https://render.com>, sign up, click **New → Web Service**.
2. Connect your GitHub account and pick the `student-management-api` repository.
3. Configure the service:
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
4. Add **Environment Variables** (the "Advanced" section, or after creation under
   *Environment*):
   - `MONGODB_URI`  → the Atlas connection string from Part 2
   - `JWT_SECRET`    → a fresh long random string:
     `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
   - `JWT_EXPIRES_IN` → `1d` (optional)
   - `NODE_ENV`       → `production` (optional)
5. Click **Create Web Service** and watch the build log.

When it finishes you get a live URL like `https://student-management-api.onrender.com`.
Verify:

```bash
curl https://student-management-api.onrender.com/api/health

BASE_URL=https://student-management-api.onrender.com npm test
```

Load demo data on the live database (run once, from your machine):

```bash
MONGODB_URI="<your-atlas-connection-string>" npm run seed
```

> Free Render services sleep after ~15 minutes of inactivity — the first request
> after a pause takes ~30–60 s to wake it. A paid plan keeps it always on.

## Other deploy options

**Railway** (<https://railway.app>): New Project → Deploy from GitHub repo → add the same
environment variables. Railway can also provision a MongoDB plugin in one click
(right-click the service → add a MongoDB database, then use the connection string it gives you).

**Docker anywhere** (VM, EC2, any cloud):

```bash
docker compose up --build -d     # starts API + MongoDB
docker compose exec api npm run seed
docker compose logs -f api
```

**Plain VPS with pm2**:

```bash
# install Node 18+, MongoDB and pm2, then:
npm ci --omit=dev
pm2 start server.js --name students-api
pm2 save && pm2 startup
```

## Production checklist

Before using this with real data, do the following:

1. **Set your own `JWT_SECRET`** (never use the shipped one in production).
2. **Change or remove the seeded demo accounts** (`admin@school.edu` / `Admin@123`).
3. **Restrict admin registration.** For the assignment, `/api/auth/register` accepts
   `"role": "admin"` so you can demo both roles. For a real system, force
   `role: 'student'` in `authController.register` and create admins with `npm run seed`
   or from the database.
4. **Restrict CORS** to your frontend origin in `server.js`
   (`app.use(cors({ origin: 'https://your-frontend.com' }))`).
5. Consider adding `helmet` (secure headers), rate limiting (`express-rate-limit`),
   and pagination for `GET /api/students` as traffic grows.
6. Prefer the native `bcrypt` package if your course requires it:
   `npm uninstall bcryptjs && npm install bcrypt` and change the two
   `require('bcryptjs')` lines in `models/User.js` to `require('bcrypt')`.
   The API is identical; native `bcrypt` just needs build tools on Windows.

## Assignment requirement → implementation map

| Requirement                                    | Where it is implemented                                              |
| --------------------------------------------- | -------------------------------------------------------------------- |
| Register/log in with email + password         | `controllers/authController.js` → `register`, `login`                  |
| Hash passwords with bcrypt                    | `models/User.js` → `pre('save')` hook (10 salt rounds)                |
| Generate a JWT after successful login         | `utils/generateToken.js`                                              |
| Authentication middleware to protect routes   | `middleware/auth.js` → `protect` (applied in `routes/studentRoutes.js`)|
| Add student (name, email, age, marks, city, department) | `controllers/studentController.js` → `createStudent`          |
| Retrieve all students / one student           | `getStudents`, `getStudentById`                                        |
| Update student information                     | `updateStudent`                                                        |
| Delete a student record                       | `deleteStudent`                                                        |
| Find students by city or department            | `getStudents` + `?city=` / `?department=`                              |
| Marks greater than a value                    | `getStudents` + `?marksGreaterThan=`                                   |
| Students within an age range                  | `getStudents` + `?minAge=` / `?maxAge=`                                |
| Sort by marks asc/desc                         | `getStudents` + `?sortBy=marks&order=asc|desc`                          |
| Admin can create/update/delete                | `middleware/auth.js` → `adminOnly` on POST/PUT/DELETE                  |
| Student can view but not modify               | write routes return `403` for role `student`                           |
