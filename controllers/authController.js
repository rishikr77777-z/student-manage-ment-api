/**
 * Auth controller — register, login, current user.
 */
const User = require('../models/User');
const generateToken = require('../utils/generateToken');

// POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // role is optional and defaults to "student" (schema default).
    // Passing an invalid role is rejected by the schema enum with a 400.
    const user = await User.create({ name, email, password, role: role || 'student' });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token: generateToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, message: 'Please provide both email and password' });
    }

    // password has select:false, so explicitly include it here
    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');

    // Same message for "unknown email" and "wrong password" so we never reveal
    // which emails exist in the system.
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    res.json({
      success: true,
      message: 'Login successful',
      token: generateToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me  (protected by the "protect" middleware)
exports.getMe = (req, res) => {
  const { _id, name, email, role, createdAt } = req.user;
  res.json({
    success: true,
    data: { id: _id, name, email, role, createdAt },
  });
};
