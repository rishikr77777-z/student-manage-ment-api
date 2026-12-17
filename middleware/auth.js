/**
 * Authentication & authorization middleware.
 *
 *  protect   → verifies the "Authorization: Bearer <token>" header, decodes the
 *              JWT, loads the matching user and attaches it to req.user.
 *              Any student route placed after it cannot be reached without a
 *              valid token (requirement: "protect routes").
 *
 *  adminOnly → allows the request through only for role === "admin".
 *              Must run AFTER protect.
 */
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const config = require('../config/config');

const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';

    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Not authenticated. Send the header: Authorization: Bearer <token>',
      });
    }

    const token = header.split(' ')[1].trim();

    let decoded;
    try {
      decoded = jwt.verify(token, config.jwtSecret);
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token. Please log in again.',
      });
    }

    // Make sure the account still exists (covers deleted users)
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'The account that owns this token no longer exists.',
      });
    }

    req.user = user; // downstream handlers can use req.user.id / req.user.role
    next();
  } catch (err) {
    next(err);
  }
};

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  return res.status(403).json({
    success: false,
    message: 'Access denied. This action requires the admin role.',
  });
};

module.exports = { protect, adminOnly };
