/**
 * Seed script — creates demo accounts and 10 sample student records.
 *
 *   npm run seed                          (uses MONGODB_URI from .env)
 *   MONGODB_URI="mongodb://..." npm run seed
 *
 * Demo accounts (change them for real use!):
 *   Admin   →  admin@school.edu   / Admin@123
 *   Student →  student@school.edu / Student@123
 */
// Capture an explicitly-passed MONGODB_URI BEFORE config.js loads .env,
// so "MONGODB_URI=... npm run seed" always wins over every fallback below.
const explicitUri = process.env.MONGODB_URI;
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const config = require('./config/config');
const User = require('./models/User');
const Student = require('./models/Student');

// While "npm run dev:memory" is running it writes its in-memory URI here,
// so seeding targets the demo database automatically.
const MEMORY_URI_FILE = path.join(__dirname, '.mongo-memory-uri');

const resolveUri = () => {
  if (explicitUri) return explicitUri; // 1) user passed it explicitly
  if (fs.existsSync(MEMORY_URI_FILE)) {
    console.log('[SEED] Demo (in-memory) server detected — seeding it.');
    return fs.readFileSync(MEMORY_URI_FILE, 'utf8').trim(); // 2) running demo mode
  }
  return config.mongoUri; // 3) whatever .env / default says
};

const DEMO_USERS = [
  { name: 'Admin User', email: 'admin@school.edu', password: 'Admin@123', role: 'admin' },
  { name: 'Student User', email: 'student@school.edu', password: 'Student@123', role: 'student' },
];

const DEMO_STUDENTS = [
  { name: 'Rahul Sharma',  email: 'rahul.sharma@school.edu',  age: 20, marks: 85, city: 'Delhi',     department: 'CSE' },
  { name: 'Priya Patel',   email: 'priya.patel@school.edu',   age: 22, marks: 91, city: 'Mumbai',    department: 'IT' },
  { name: 'Aman Verma',    email: 'aman.verma@school.edu',    age: 19, marks: 74, city: 'Delhi',     department: 'ECE' },
  { name: 'Sneha Iyer',    email: 'sneha.iyer@school.edu',    age: 21, marks: 88, city: 'Chennai',   department: 'CSE' },
  { name: 'Vikram Singh',  email: 'vikram.singh@school.edu',  age: 23, marks: 67, city: 'Jaipur',    department: 'Mechanical' },
  { name: 'Ananya Das',    email: 'ananya.das@school.edu',    age: 20, marks: 95, city: 'Kolkata',   department: 'CSE' },
  { name: 'Karan Mehta',   email: 'karan.mehta@school.edu',   age: 22, marks: 78, city: 'Mumbai',    department: 'IT' },
  { name: 'Neha Gupta',    email: 'neha.gupta@school.edu',    age: 21, marks: 82, city: 'Delhi',     department: 'ECE' },
  { name: 'Arjun Nair',    email: 'arjun.nair@school.edu',    age: 24, marks: 71, city: 'Kochi',     department: 'Civil' },
  { name: 'Divya Reddy',   email: 'divya.reddy@school.edu',   age: 20, marks: 89, city: 'Hyderabad', department: 'CSE' },
];

(async () => {
  try {
    await mongoose.connect(resolveUri(), { serverSelectionTimeoutMS: 8000 });
    console.log('[SEED] Connected to MongoDB');

    // 1) Reset the student records collection
    await Student.deleteMany({});

    // 2) Upsert demo users (save() runs the bcrypt pre-save hook)
    for (const u of DEMO_USERS) {
      let user = await User.findOne({ email: u.email });
      if (!user) user = new User(u);
      else Object.assign(user, u); // keeps password in sync with this file
      await user.save();
    }

    // 3) Insert sample students
    const inserted = await Student.insertMany(DEMO_STUDENTS);

    console.log(`[SEED] Seeded ${DEMO_USERS.length} demo users and ${inserted.length} students.`);
    console.log('[SEED] Demo accounts:');
    console.log('         Admin   →  admin@school.edu    /  Admin@123');
    console.log('         Student →  student@school.edu  /  Student@123');
    console.log('[SEED] Done. You can now start the API and log in.');
  } catch (err) {
    console.error('[SEED ERROR]', err.message);
    console.error(
      'Hint: if the demo (dev:memory) server is not running, delete the file .mongo-memory-uri and try again.'
    );
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
})();
