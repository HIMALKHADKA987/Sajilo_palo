/**
 * Centralized Global Error Handler
 */
const errorHandler = (err, req, res, next) => {
  console.error('--- Global Error Caught ---');
  console.error('Stack:', err.stack);
  console.error('---------------------------');

  const status = err.status || 500;
  const message = err.message || 'An internal server error occurred';

  // In production, we don't want to expose raw error details to the user
  const isProduction = process.env.NODE_ENV === 'production';

  res.status(status).json({
    error: message,
    ...(isProduction ? {} : { detail: err.toString() })
  });
};

module.exports = errorHandler;
