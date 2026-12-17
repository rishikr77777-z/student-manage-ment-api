/**
 * User model — accounts used for authentication.
 * Passwords are hashed with bcrypt (10 salt rounds) in a pre-save hook and
 * are excluded from queries by default (`select: false`).
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // never returned by normal find() queries
    },
    role: {
      type: String,
      enum: {
        values: ['admin', 'student'],
        message: 'Role must be either "admin" or "student"',
      },
      default: 'student',
    },
  },
  {
    timestamps: true,
  }
);

// Hide mongoose internals from API responses
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

// Hash the password with bcrypt before saving (only when it was set or changed)
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
    next();
  } catch (err) {
    next(err);
  }
});

// Compare a plain-text candidate password against the stored bcrypt hash
userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
