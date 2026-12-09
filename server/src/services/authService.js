import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

const BCRYPT_ROUNDS = 10;

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: env.cookieMaxAgeMs,
  };
}

export function getClearAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/',
  };
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      tv: user.tokenVersion ?? 0,
      role: user.role || 'user',
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function withAdminCapability(publicUser) {
  const isPersistedAdmin = publicUser.role === 'admin';
  const devOverrideActive = !env.isProduction && env.devAdminAccess;
  return {
    ...publicUser,
    adminAccess: {
      allowed: isPersistedAdmin || devOverrideActive,
      mode: isPersistedAdmin
        ? 'persisted-admin'
        : devOverrideActive
          ? 'dev-override'
          : 'none',
    },
  };
}

export async function registerUser({ name, email, password }) {
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.', 'EMAIL_ALREADY_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({
    name,
    email,
    passwordHash,
    tokenVersion: 0,
    role: 'user',
  });

  const token = signAuthToken(user);
  return {
    user: withAdminCapability(user.toPublicJSON()),
    token,
  };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash +tokenVersion');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const token = signAuthToken(user);
  return {
    user: withAdminCapability(user.toPublicJSON()),
    token,
  };
}

export async function invalidateSessionByToken(token) {
  if (!token) return;
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (payload?.sub) {
      await User.findByIdAndUpdate(payload.sub, { $inc: { tokenVersion: 1 } });
    }
  } catch {
    // Token may already be expired or invalid; clearing cookie is sufficient.
  }
}

export async function verifySessionToken(token) {
  if (!token) {
    throw new ApiError(401, 'Authentication required.', 'UNAUTHORIZED');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired authentication session.', 'INVALID_TOKEN');
  }

  if (!payload?.sub) {
    throw new ApiError(401, 'Invalid authentication payload.', 'INVALID_TOKEN');
  }

  const user = await User.findById(payload.sub).select('+tokenVersion');
  if (!user) {
    throw new ApiError(401, 'Account no longer exists.', 'UNAUTHORIZED');
  }

  const tokenVersion = typeof payload.tv === 'number' ? payload.tv : 0;
  if (tokenVersion !== (user.tokenVersion ?? 0)) {
    throw new ApiError(401, 'Session has been logged out.', 'SESSION_REVOKED');
  }

  return withAdminCapability(user.toPublicJSON());
}

export function verifySessionJwtOnly(token) {
  if (!token) {
    throw new ApiError(401, 'Authentication required.', 'UNAUTHORIZED');
  }
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired authentication session.', 'INVALID_TOKEN');
  }
  if (!payload?.sub) {
    throw new ApiError(401, 'Invalid authentication payload.', 'INVALID_TOKEN');
  }
  const role = payload.role === 'admin' ? 'admin' : 'user';
  return withAdminCapability({
    id: String(payload.sub),
    role,
  });
}
