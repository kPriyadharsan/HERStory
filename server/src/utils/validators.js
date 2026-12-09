import mongoose from 'mongoose';
import { ApiError } from './ApiError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const BASE64_DATA_URI_REGEX = /^data:(?:[^;]+)?(?:;[^,]+)*;base64,/i;

export const RESERVED_SLUGS = new Set([
  'api',
  'admin',
  'auth',
  'dashboard',
  'engine-test',
  'experience',
  'login',
  'preview',
  'register',
  'studio',
]);

export function assertValidObjectId(id, label = 'resource ID') {
  if (!id || typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label}.`, 'INVALID_OBJECT_ID');
  }
}

export function slugifyText(input) {
  const normalized = String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized || 'our-story';
}

export function validateSlugOrThrow(slug) {
  if (typeof slug !== 'string' || !SLUG_REGEX.test(slug)) {
    throw new ApiError(
      400,
      'Slug must use lowercase letters, numbers, and hyphens only.',
      'INVALID_SLUG'
    );
  }
  if (RESERVED_SLUGS.has(slug)) {
    throw new ApiError(400, `Slug "${slug}" is reserved.`, 'RESERVED_SLUG');
  }
}

export function validateRegisterInput(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  const details = [];
  if (name.length < 2 || name.length > 80) {
    details.push({ field: 'name', message: 'Name must be between 2 and 80 characters.' });
  }
  if (!EMAIL_REGEX.test(email)) {
    details.push({ field: 'email', message: 'Please provide a valid email address.' });
  }
  if (password.length < 8 || password.length > 128) {
    details.push({ field: 'password', message: 'Password must be between 8 and 128 characters.' });
  }

  if (details.length > 0) {
    throw new ApiError(400, 'Registration validation failed.', 'VALIDATION_ERROR', details);
  }

  return { name, email, password };
}

export function validateLoginInput(body = {}) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!EMAIL_REGEX.test(email) || !password) {
    throw new ApiError(400, 'Valid email and password are required.', 'VALIDATION_ERROR');
  }

  return { email, password };
}

function assertNoBase64UrlsInPayload(obj, pathPrefix = '') {
  if (!obj || typeof obj !== 'object') return;
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => assertNoBase64UrlsInPayload(item, `${pathPrefix}[${idx}]`));
    return;
  }
  for (const [key, value] of Object.entries(obj)) {
    const nextPath = pathPrefix ? `${pathPrefix}.${key}` : key;
    if ((key === 'url' || key === 'posterUrl' || key === 'secureUrl') && typeof value === 'string') {
      if (BASE64_DATA_URI_REGEX.test(value.trim())) {
        throw new ApiError(
          400,
          `Embedded base64 media is not permitted at ${nextPath}.`,
          'BASE64_MEDIA_REJECTED'
        );
      }
    } else if (value && typeof value === 'object') {
      assertNoBase64UrlsInPayload(value, nextPath);
    }
  }
}

export function sanitizeExperiencePayload(rawBody = {}) {
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    throw new ApiError(400, 'Request body must be a JSON object.', 'INVALID_PAYLOAD');
  }

  assertNoBase64UrlsInPayload(rawBody);

  const allowedKeys = [
    'title',
    'slug',
    'status',
    'recipient',
    'recipientName',
    'introduction',
    'branding',
    'brandWordmark',
    'theme',
    'navigation',
    'preloader',
    'hero',
    'chapters',
    'gallery',
    'music',
    'audio',
    'effects',
    'ending',
    'privacy',
  ];

  const sanitized = {};
  for (const key of allowedKeys) {
    if (rawBody[key] !== undefined) {
      sanitized[key] = rawBody[key];
    }
  }

  // Normalize top-level frontend convenience aliases into schema structure
  if (typeof sanitized.recipientName === 'string' || typeof sanitized.introduction === 'string') {
    sanitized.recipient = {
      ...(sanitized.recipient && typeof sanitized.recipient === 'object' ? sanitized.recipient : {}),
      ...(typeof sanitized.recipientName === 'string' ? { name: sanitized.recipientName } : {}),
      ...(typeof sanitized.introduction === 'string'
        ? { introduction: sanitized.introduction }
        : {}),
    };
    delete sanitized.recipientName;
    delete sanitized.introduction;
  }

  if (typeof sanitized.brandWordmark === 'string') {
    sanitized.branding = {
      ...(sanitized.branding && typeof sanitized.branding === 'object' ? sanitized.branding : {}),
      brandWordmark: sanitized.brandWordmark,
    };
    delete sanitized.brandWordmark;
  }

  if (sanitized.audio && typeof sanitized.audio === 'object' && !sanitized.music) {
    sanitized.music = sanitized.audio;
    delete sanitized.audio;
  }

  if (sanitized.chapters !== undefined) {
    if (
      !Array.isArray(sanitized.chapters) ||
      sanitized.chapters.length < 1 ||
      sanitized.chapters.length > 10
    ) {
      throw new ApiError(
        400,
        'Experience must contain between 1 and 10 chapters.',
        'INVALID_CHAPTER_COUNT'
      );
    }
  }

  if (sanitized.slug !== undefined) {
    sanitized.slug = String(sanitized.slug).trim().toLowerCase();
    validateSlugOrThrow(sanitized.slug);
  }

  return sanitized;
}
