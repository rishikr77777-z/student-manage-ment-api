/**
 * Signs a JWT for an authenticated user.
 * Payload contains the user id and role; expiry comes from JWT_EXPIRES_IN.
 */
const jwt = require('jsonwebtoken');
const config = require('../config/config');

const generateToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });

module.exports = generateToken;
