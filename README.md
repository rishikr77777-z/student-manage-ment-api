# Student Management System API
Node.js, Express, MongoDB, JWT and bcrypt.

## Run
1. Install Node.js (LTS) and MongoDB (or use a free MongoDB Atlas cluster).
2. `npm install`
3. Copy `.env.example` to `.env` and set `MONGO_URI` and `JWT_SECRET`.
4. `npm start`
5. Register a user, run `npm run make-admin -- your@email.com`, then log in.

## Endpoints
| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/students, /api/students/:id | Logged in |
| POST | /api/students | Admin |
| PUT, DELETE | /api/students/:id | Admin |

Send `Authorization: Bearer <token>` on student routes.

Filters: `/api/students?city=Patna&department=CSE&minMarks=60&minAge=18&maxAge=22&sort=desc&page=1&limit=5`
