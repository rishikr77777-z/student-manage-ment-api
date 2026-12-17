/**
 * Demo mode — runs the API against an IN-MEMORY MongoDB.
 *
 *   npm run dev:memory
 *
 * No MongoDB installation needed: mongodb-memory-server downloads a real
 * mongod binary once and runs it in RAM (data is lost when you stop it).
 * Perfect for trying the API instantly; use "npm start" for real data.
 */
const fs = require('fs');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

// Seed script reads this file so "npm run seed" targets the demo database
// while it is running. Removed automatically on shutdown.
const URI_FILE = path.join(__dirname, '..', '.mongo-memory-uri');

(async () => {
  console.log('[DEMO] Starting in-memory MongoDB (first run downloads the mongod binary, please wait)...');

  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri('student_management_db');

  // Set the URI before requiring the app so config picks it up.
  // dotenv never overwrites variables that are already set.
  process.env.MONGODB_URI = uri;
  if (!process.env.JWT_SECRET) process.env.JWT_SECRET = 'demo-mode-secret-not-for-production';

  fs.writeFileSync(URI_FILE, uri);
  process.on('exit', () => { try { fs.unlinkSync(URI_FILE); } catch (_) { /* already gone */ } });

  console.log(`[DEMO] In-memory MongoDB ready at ${uri}`);

  const { startServer } = require('../server');
  await startServer();

  console.log('[DEMO] Tip: run "npm run seed" in another terminal to load sample data.');
  console.log('[DEMO] Remember: data lives in RAM and is wiped when this process stops.');
})().catch((err) => {
  console.error('[DEMO ERROR]', err.message);
  process.exit(1);
});
