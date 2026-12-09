import { env } from '../config/env.js';
import {
  getAuthCookieOptions,
  getClearAuthCookieOptions,
  invalidateSessionByToken,
  loginUser,
  registerUser,
} from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validateLoginInput, validateRegisterInput } from '../utils/validators.js';

export const register = asyncHandler(async (req, res) => {
  const input = validateRegisterInput(req.body);
  const { user, token } = await registerUser(input);

  res.cookie(env.authCookieName, token, getAuthCookieOptions());
  res.status(201).json({
    success: true,
    data: { user },
  });
});

export const login = asyncHandler(async (req, res) => {
  const input = validateLoginInput(req.body);
  const { user, token } = await loginUser(input);

  res.cookie(env.authCookieName, token, getAuthCookieOptions());
  res.status(200).json({
    success: true,
    data: { user },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[env.authCookieName] || '';
  await invalidateSessionByToken(token);

  res.clearCookie(env.authCookieName, getClearAuthCookieOptions());
  res.status(200).json({
    success: true,
    data: { loggedOut: true },
  });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});
