/**
 * Central configuration. Loads .env once and validates the critical values
 * so the server fails fast with a helpful message instead of misbehaving.
 */
require('dotenv').config();

const env = (process.env.NODE_ENV || 'development').toLowerCase();

const config = {
  env,
  port: parseInt(process.env.PORT, 10) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/student_management_db',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
};

if (!config.jwtSecret) {
  console.error(
    '[CONFIG ERROR] JWT_SECRET is not set.\n' +
      '  Fix: copy .env.example to .env and fill in a long random string, or set the JWT_SECRET environment variable.\n' +
      '  Generate one with: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"'
  );
  process.exit(1);
}

if (config.env === 'production' && config.jwtSecret.length < 32) {
  console.error(
    '[CONFIG ERROR] JWT_SECRET is too short for production (min 32 characters).\n' +
      '  Generate a strong one with: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"'
  );
  process.exit(1);
}

module.exports = config;
