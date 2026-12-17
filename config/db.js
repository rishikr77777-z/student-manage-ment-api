/**
 * MongoDB connection helper (Mongoose).
 * Exits the process when the database is unreachable so that platforms such
 * as Render / Railway / Docker restart the service instead of serving a dead API.
 */
const mongoose = require('mongoose');
const config = require('./config');

const connectDB = async (uri = config.mongoUri) => {
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log(`[DB] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    console.error('[DB ERROR] Could not connect to MongoDB:', err.message);
    console.error(
      '\nTroubleshooting:\n' +
        '  1. Is MongoDB running locally?          -> start it, or use "npm run dev:memory"\n' +
        '  2. Using MongoDB Atlas?                 -> paste the full connection string into MONGODB_URI in .env\n' +
        '  3. Using Docker?                         -> docker compose up --build\n'
    );
    process.exit(1);
  }
};

module.exports = connectDB;
