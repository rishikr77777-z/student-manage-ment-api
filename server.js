/**
 * Student Management System — API entry point.
 *
 * Run locally:            npm start          (needs MongoDB, see .env)
 * Run without MongoDB:   npm run dev:memory  (in-memory database, demo mode)
 * Run in Docker:          docker compose up --build
 */
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const config = require('./config/config');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const studentRoutes = require('./routes/studentRoutes');

const app = express();

// --- basic middleware ---
app.disable('x-powered-by');
app.use(cors());                                   // allow frontend apps to call the API
app.use(express.json({ limit: '10kb' }));          // parse JSON bodies
if (config.env !== 'test') app.use(morgan('dev')); // request logging

// --- routes ---
app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok', uptime: `${Math.round(process.uptime())}s` });
});

app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);

// --- 404 + error handling ---
app.use(notFound);
app.use(errorHandler);

// --- start ---
const startServer = async () => {
  await connectDB();
  const server = app.listen(config.port, () => {
    console.log(`[API] Student Management API running on http://localhost:${config.port}  (env: ${config.env})`);
  });

  // graceful shutdown (used by Docker / Render / Railway deploys)
  const shutdown = (signal) => {
    console.log(`\n[API] ${signal} received — shutting down`);
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return server;
};

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
