/**
 * Central error handling. Converts Mongoose / JWT errors into clean JSON
 * responses with the right status codes instead of leaking stack traces.
 */

// Handler for routes that match no endpoint
const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Something went wrong on the server';

  // Bad ObjectId / bad enum value etc.
  if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for "${err.path}"`;
  }

  // Schema validation failures -> collect all messages
  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join('; ');
  }

  // Duplicate key (unique email etc.)
  if (err.code === 11000) {
    status = 400;
    const field = Object.keys(err.keyValue || {}).join(', ') || 'field';
    message = `Duplicate value for "${field}" — it must be unique`;
  }

  if (status >= 500) console.error('[ERROR]', err);

  res.status(status).json({ success: false, message });
};

module.exports = { notFound, errorHandler };
