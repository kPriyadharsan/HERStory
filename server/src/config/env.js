import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const parseOrigins = (value) => {
  if (!value) {
    return ['http://localhost:5173'];
  }
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

function parseDurationMs(value, fallbackMs = 7 * 24 * 60 * 60 * 1000) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string' || !value.trim()) return fallbackMs;

  const trimmed = value.trim();
  const match = /^(\d+)\s*(ms|s|m|h|d)?$/i.exec(trimmed);
  if (!match) return fallbackMs;

  const amount = Number(match[1]);
  const unit = (match[2] || 's').toLowerCase();
  const multipliers = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * (multipliers[unit] || 1000);
}

function parsePositiveInt(value, fallback) {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? Math.floor(num) : fallback;
}

const rawJwtSecret = process.env.JWT_SECRET?.trim() || '';
const isPlaceholderSecret =
  !rawJwtSecret || rawJwtSecret === 'replace_with_a_long_random_secret_string';

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

// Development-only admin override: NEVER active when NODE_ENV === 'production'
const rawDevAdminAccess =
  String(process.env.DEV_ADMIN_ACCESS || '').trim().toLowerCase() === 'true';
const devAdminAccess = !isProduction && rawDevAdminAccess;

if (isProduction && isPlaceholderSecret) {
  throw new Error('JWT_SECRET must be set to a strong secret in production.');
}

const resolvedJwtSecret = isPlaceholderSecret
  ? crypto.randomBytes(32).toString('hex')
  : rawJwtSecret;

if (isPlaceholderSecret && nodeEnv !== 'test') {
  console.warn(
    '[env] JWT_SECRET is not configured; using an ephemeral runtime secret for this process.'
  );
}

const jwtExpiresIn = process.env.JWT_EXPIRES_IN?.trim() || '7d';

const cloudinaryCloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || '';
const cloudinaryApiKey = process.env.CLOUDINARY_API_KEY?.trim() || '';
const cloudinaryApiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || '';

const isCloudinaryConfigured = Boolean(
  cloudinaryCloudName && cloudinaryApiKey && cloudinaryApiSecret
);

export const env = {
  nodeEnv,
  isProduction,
  devAdminAccess,
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI?.trim() || '',
  clientOrigins: parseOrigins(process.env.CLIENT_ORIGIN),
  jwtSecret: resolvedJwtSecret,
  jwtExpiresIn,
  authCookieName: process.env.AUTH_COOKIE_NAME?.trim() || 'ourstory_token',
  cookieMaxAgeMs: parseDurationMs(jwtExpiresIn),
  cloudinary: {
    cloudName: cloudinaryCloudName,
    apiKey: cloudinaryApiKey,
    apiSecret: cloudinaryApiSecret,
    configured: isCloudinaryConfigured,
  },
  uploadLimits: {
    imageBytes: parsePositiveInt(process.env.MAX_IMAGE_BYTES, 15 * 1024 * 1024),
    videoBytes: parsePositiveInt(process.env.MAX_VIDEO_BYTES, 100 * 1024 * 1024),
    audioBytes: parsePositiveInt(process.env.MAX_AUDIO_BYTES, 25 * 1024 * 1024),
  },
  adminUploadLimits: {
    maxVideoBytes: parsePositiveInt(process.env.ADMIN_MAX_VIDEO_BYTES, 20 * 1024 * 1024),
    maxVideoDurationSeconds: parsePositiveInt(
      process.env.ADMIN_MAX_VIDEO_DURATION_SECONDS,
      15
    ),
  },
};
