import { env } from '../config/env.js';

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || Number(err.http_code || err.error?.http_code) || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.error?.message || err.message || 'An unexpected error occurred.';
  let details = err.details || null;

  if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Request data validation failed.';
    details = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  } else if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_IDENTIFIER';
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Invalid or expired authentication session.';
  } else if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_KEY';
    const duplicateFields = Object.keys(err.keyPattern || {});
    message = duplicateFields.length
      ? `Duplicate value for ${duplicateFields.join(', ')}.`
      : 'Resource already exists.';
  }

  if (statusCode >= 500) {
    console.error('[server:error]', err);
    if (env.isProduction) {
      message = 'Internal server error.';
    }
  }

  const payload = {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
      ...(!env.isProduction && err.stack ? { stack: err.stack } : {}),
    },
  };

  res.status(statusCode).json(payload);
}
