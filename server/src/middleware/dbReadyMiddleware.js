import { isDatabaseConnected } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';

export function requireDatabaseConnection(_req, _res, next) {
  if (!isDatabaseConnected()) {
    return next(
      new ApiError(
        503,
        'Database connection is not ready. Please try again shortly.',
        'DATABASE_UNAVAILABLE'
      )
    );
  }
  return next();
}
