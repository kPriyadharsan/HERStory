import { env } from '../config/env.js';
import { verifySessionToken } from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[env.authCookieName] || '';
  const user = await verifySessionToken(token);
  req.user = user;
  next();
});
