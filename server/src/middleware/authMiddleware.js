import { isDatabaseConnected } from '../config/db.js';
import { env } from '../config/env.js';
import { verifySessionJwtOnly, verifySessionToken } from '../services/authService.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function hasAdminAccess(user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  // Development-only override: strictly disabled when NODE_ENV === 'production'
  if (!env.isProduction && env.devAdminAccess) {
    return true;
  }
  return false;
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[env.authCookieName] || '';
  const user = await verifySessionToken(token);
  req.user = user;
  next();
});

export const requireAdmin = [
  requireAuth,
  (req, _res, next) => {
    if (!hasAdminAccess(req.user)) {
      return next(
        new ApiError(
          403,
          'Administrator privileges are required to access this resource.',
          'ADMIN_ACCESS_REQUIRED'
        )
      );
    }
    req.adminAccessMode =
      req.user.role === 'admin' ? 'persisted-admin' : 'dev-override';
    return next();
  },
];

/**
 * Used solely on GET /api/admin/system-status so authenticated admins can inspect
 * live MongoDB disconnected state without hitting a 500 or bypassing JWT checks.
 */
export const requireAdminAllowDegradedDb = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[env.authCookieName] || '';
  const user = isDatabaseConnected()
    ? await verifySessionToken(token)
    : verifySessionJwtOnly(token);

  if (!hasAdminAccess(user)) {
    throw new ApiError(
      403,
      'Administrator privileges are required to access this resource.',
      'ADMIN_ACCESS_REQUIRED'
    );
  }

  req.user = user;
  req.adminAccessMode = user.role === 'admin' ? 'persisted-admin' : 'dev-override';
  next();
});
