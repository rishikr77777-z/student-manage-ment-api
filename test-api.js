#!/usr/bin/env node
/**
 * End-to-end smoke test for the Student Management API.
 *
 *   1) Start the server first:   npm run dev:memory   (or npm start / docker compose up)
 *   2) Run the tests:            npm test
 *
 * Optionally target a deployed server:  BASE_URL=https://your-app.onrender.com npm test
 *
 * Uses only Node's built-in fetch — no extra dependencies.
 */
const crypto = require('crypto');

const BASE = process.env.BASE_URL || process.argv[2] || 'http://localhost:5000';

let passed = 0;
let failed = 0;

function check(name, condition, extra) {
  if (condition) {
    passed += 1;
    console.log(`  [PASS] ${name}`);
  } else {
    failed += 1;
    console.log(`  [FAIL] ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

async function api(method, path, { token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch (_) {
    /* non-JSON response */
  }
  return { status: res.status, json };
}

const hasIds = (resp, source) =>
  Array.isArray(resp?.json?.data) &&
  source.every((s) => resp.json.data.some((x) => x._id === s._id));

(async () => {
  console.log(`\nTesting Student Management API at ${BASE}\n`);
  const stamp = Date.now();
  const studentEmail = `student${stamp}@test.local`;
  const adminEmail = `admin${stamp}@test.local`;

  /* ---------------- 1. Health ---------------- */
  console.log('— Health check');
  let r = await api('GET', '/api/health');
  check('GET /api/health returns 200 ok', r.status === 200 && r.json?.success === true);

  /* ---------------- 2. Authentication ---------------- */
  console.log('— Authentication (register / login / JWT)');
  r = await api('POST', '/api/auth/register', {
    body: { name: 'Test Student', email: studentEmail, password: 'secret123' },
  });
  check('register returns 201 and a JWT', r.status === 201 && typeof r.json?.token === 'string');
  check('register defaults role to student', r.json?.user?.role === 'student');

  r = await api('POST', '/api/auth/register', {
    body: { name: 'Test Student', email: studentEmail, password: 'secret123' },
  });
  check('duplicate email rejected with 400', r.status === 400);

  r = await api('POST', '/api/auth/register', {
    body: { name: 'Short Pw', email: `s${stamp}@test.local`, password: '123' },
  });
  check('password shorter than 6 chars rejected with 400', r.status === 400);

  r = await api('POST', '/api/auth/login', { body: { email: studentEmail, password: 'secret123' } });
  check('login returns 200 and a JWT', r.status === 200 && typeof r.json?.token === 'string');
  const studentToken = r.json?.token;

  r = await api('POST', '/api/auth/login', { body: { email: studentEmail, password: 'wrong-password' } });
  check('wrong password rejected with 401', r.status === 401);

  r = await api('POST', '/api/auth/register', {
    body: { name: 'Test Admin', email: adminEmail, password: 'admin12345', role: 'admin' },
  });
  check('register with role admin accepted (201)', r.status === 201 && r.json?.user?.role === 'admin');

  r = await api('POST', '/api/auth/login', { body: { email: adminEmail, password: 'admin12345' } });
  check('admin login returns 200 and a JWT', r.status === 200 && typeof r.json?.token === 'string');
  const adminToken = r.json?.token;

  r = await api('GET', '/api/auth/me', { token: studentToken });
  check('GET /api/auth/me with token returns the account', r.status === 200 && r.json?.data?.email === studentEmail);

  r = await api('GET', '/api/auth/me', {});
  check('protected route without token rejected with 401', r.status === 401);

  r = await api('GET', '/api/auth/me', { token: 'not.a.real.jwt' });
  check('invalid token rejected with 401', r.status === 401);

  /* ---------------- 3. Student records & role rules ---------------- */
  console.log('— Student records & role-based authorization');
  const mk = (name, email, age, marks, city, department) => ({ name, email, age, marks, city, department });
  const batch = [
    mk('Filter One',   `f1_${stamp}@test.local`, 18, 55, 'Delhi',  'CSE'),
    mk('Filter Two',   `f2_${stamp}@test.local`, 20, 75, 'Delhi',  'ECE'),
    mk('Filter Three', `f3_${stamp}@test.local`, 22, 92, 'Mumbai', 'CSE'),
    mk('Filter Four',  `f4_${stamp}@test.local`, 19, 88, 'Pune',   'IT'),
    mk('Filter Five',  `f5_${stamp}@test.local`, 25, 61, 'Delhi',  'CSE'),
    mk('Filter Six',   `f6_${stamp}@test.local`, 21, 79, 'Mumbai', 'ME'),
  ];

  const created = [];
  for (const s of batch) {
    r = await api('POST', '/api/students', { token: adminToken, body: s });
    if (r.status === 201 && r.json?.data?._id) created.push(r.json.data);
  }
  check('admin can create students (6 x 201)', created.length === 6, `created ${created.length}/6`);

  r = await api('POST', '/api/students', {
    token: adminToken,
    body: mk('Duplicate', batch[0].email, 20, 50, 'Delhi', 'CSE'),
  });
  check('duplicate student email rejected with 400', r.status === 400);

  r = await api('POST', '/api/students', {
    token: adminToken,
    body: mk('Bad Age', `age_${stamp}@test.local`, 3, 50, 'Delhi', 'CSE'),
  });
  check('invalid age rejected with 400', r.status === 400);

  r = await api('POST', '/api/students', { body: batch[0] });
  check('create without token rejected with 401', r.status === 401);

  r = await api('POST', '/api/students', {
    token: studentToken,
    body: mk('NotAllowed', `na_${stamp}@test.local`, 20, 50, 'Delhi', 'CSE'),
  });
  check('student role cannot create records (403)', r.status === 403);

  r = await api('GET', '/api/students', {});
  check('list without token rejected with 401', r.status === 401);

  r = await api('GET', '/api/students', { token: studentToken });
  check('student role can list records (200)', r.status === 200 && Array.isArray(r.json?.data));
  check('all created students appear in the list', hasIds(r, created));

  /* ---------------- 4. Search / filtering / sorting ---------------- */
  console.log('— Search, filtering & sorting');

  r = await api('GET', '/api/students?city=Delhi', { token: studentToken });
  check('?city= returns only that city', r.json?.data?.every((s) => s.city === 'Delhi') === true);
  check(
    '?city= includes all created Delhi students',
    hasIds(r, created.filter((s) => s.city === 'Delhi'))
  );

  r = await api('GET', '/api/students?department=CSE', { token: studentToken });
  check('?department= returns only that department', r.json?.data?.every((s) => s.department === 'CSE') === true);
  check(
    '?department= includes all created CSE students',
    hasIds(r, created.filter((s) => s.department === 'CSE'))
  );

  r = await api('GET', '/api/students?city=Delhi&department=CSE', { token: studentToken });
  check('?city= + ?department= combine (AND)', r.json?.data?.every((s) => s.city === 'Delhi' && s.department === 'CSE') === true);

  r = await api('GET', '/api/students?marksGreaterThan=80', { token: studentToken });
  check('?marksGreaterThan= returns only marks > 80', r.json?.data?.every((s) => s.marks > 80) === true);
  check(
    '?marksGreaterThan= includes the created high scorers',
    hasIds(r, created.filter((s) => s.marks > 80))
  );

  r = await api('GET', '/api/students?marksGreaterThan=abc', { token: studentToken });
  check('non-numeric marksGreaterThan rejected with 400', r.status === 400);

  r = await api('GET', '/api/students?minAge=20&maxAge=22', { token: studentToken });
  check('?minAge&maxAge returns students inside the range', r.json?.data?.every((s) => s.age >= 20 && s.age <= 22) === true);
  check(
    '?minAge&maxAge includes the created students aged 20-22',
    hasIds(r, created.filter((s) => s.age >= 20 && s.age <= 22))
  );

  r = await api('GET', '/api/students?sortBy=marks&order=desc', { token: studentToken });
  let marks = r.json?.data?.map((s) => s.marks) || [];
  check('?sortBy=marks&order=desc sorts descending', marks.every((m, i) => i === 0 || marks[i - 1] >= m));

  r = await api('GET', '/api/students?sortBy=marks&order=asc', { token: studentToken });
  marks = r.json?.data?.map((s) => s.marks) || [];
  check('?sortBy=marks&order=asc sorts ascending', marks.every((m, i) => i === 0 || marks[i - 1] <= m));

  /* ---------------- 5. Single record ---------------- */
  console.log('— Get by id');
  const target = created[0];
  r = await api('GET', `/api/students/${target._id}`, { token: studentToken });
  check('GET /api/students/:id returns the right student', r.status === 200 && r.json?.data?._id === target._id);

  r = await api('GET', '/api/students/not-an-object-id', { token: studentToken });
  check('malformed id rejected with 400', r.status === 400);

  const randomId = crypto.randomBytes(12).toString('hex');
  r = await api('GET', `/api/students/${randomId}`, { token: studentToken });
  check('valid but unknown id returns 404', r.status === 404);

  /* ---------------- 6. Update & delete + authorization ---------------- */
  console.log('— Update / delete & authorization');
  r = await api('PUT', `/api/students/${target._id}`, { token: studentToken, body: { marks: 10 } });
  check('student role cannot update (403)', r.status === 403);

  r = await api('PUT', `/api/students/${target._id}`, { token: adminToken, body: { marks: 99, city: 'Goa' } });
  check('admin updates a student (200, new values)', r.status === 200 && r.json?.data?.marks === 99 && r.json?.data?.city === 'Goa');

  r = await api('PUT', `/api/students/${target._id}`, { token: adminToken, body: { age: 300 } });
  check('invalid update values rejected with 400', r.status === 400);

  r = await api('DELETE', `/api/students/${target._id}`, { token: studentToken });
  check('student role cannot delete (403)', r.status === 403);

  r = await api('DELETE', `/api/students/${target._id}`, { token: adminToken });
  check('admin deletes a student (200)', r.status === 200);

  r = await api('GET', `/api/students/${target._id}`, { token: adminToken });
  check('deleted student is gone (404)', r.status === 404);

  /* ---------------- summary ---------------- */
  console.log('——————————————————————————————————————');
  console.log(`RESULT: ${passed} passed, ${failed} failed (${passed + failed} total)`);
  if (failed > 0) {
    console.log('SOME CHECKS FAILED');
    process.exit(1);
  }
  console.log('ALL CHECKS PASSED');
  process.exit(0);
})().catch((err) => {
  console.error('Test run crashed:', err.message);
  console.error(`Is the API running at ${BASE}? Start it with "npm run dev:memory" first.`);
  process.exit(1);
});
