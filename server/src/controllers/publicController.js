import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Experience } from '../models/Experience.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function sanitizePublicExperience(doc) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  delete obj.ownerId;
  if (obj.privacy) {
    delete obj.privacy.passcodeHash;
  }
  return obj;
}

function getViewerCookieName(slug) {
  return `ourstory_view_${slug}`;
}

function hasValidUnlockCookie(req, slug) {
  const token = req.cookies?.[getViewerCookieName(slug)];
  if (!token) return false;
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    return payload?.slug === slug && payload?.purpose === 'viewer_unlock';
  } catch {
    return false;
  }
}

export const getPublicExperience = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  const doc = await Experience.findOne({ slug, status: 'published' }).lean();

  if (!doc) {
    throw new ApiError(404, 'Published experience not found.', 'PUBLIC_EXPERIENCE_NOT_FOUND');
  }

  const visibility = doc.privacy?.visibility || (doc.privacy?.isPublic ? 'public' : 'unlisted');
  if (visibility === 'unlisted') {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  }

  if (doc.privacy?.passcodeProtected && !hasValidUnlockCookie(req, slug)) {
    res.status(200).json({
      success: true,
      data: {
        requiresPasscode: true,
        preview: {
          slug: doc.slug,
          title: doc.title,
          branding: doc.branding,
          theme: doc.theme,
          recipientName: doc.recipient?.name || '',
        },
      },
    });
    return;
  }

  res.status(200).json({
    success: true,
    data: {
      requiresPasscode: false,
      experience: sanitizePublicExperience(doc),
    },
  });
});

export const unlockPublicExperience = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';

  const doc = await Experience.findOne({ slug, status: 'published' }).select('+privacy.passcodeHash');
  if (!doc) {
    throw new ApiError(404, 'Published experience not found.', 'PUBLIC_EXPERIENCE_NOT_FOUND');
  }

  if (doc.privacy?.passcodeProtected) {
    if (!passcode || !doc.privacy.passcodeHash) {
      throw new ApiError(401, 'Valid passcode is required.', 'INVALID_PASSCODE');
    }
    const matches = await bcrypt.compare(passcode, doc.privacy.passcodeHash);
    if (!matches) {
      throw new ApiError(401, 'Incorrect passcode.', 'INVALID_PASSCODE');
    }

    const viewerToken = jwt.sign(
      { slug, purpose: 'viewer_unlock' },
      env.jwtSecret,
      { expiresIn: '24h' }
    );

    res.cookie(getViewerCookieName(slug), viewerToken, {
      httpOnly: true,
      secure: env.isProduction,
      sameSite: env.isProduction ? 'none' : 'lax',
      path: '/',
      maxAge: 24 * 60 * 60 * 1000,
    });
  }

  res.status(200).json({
    success: true,
    data: {
      requiresPasscode: false,
      experience: sanitizePublicExperience(doc),
    },
  });
});

export const getFeaturedPublicExperience = asyncHandler(async (_req, res) => {
  const doc = await Experience.findOne({
    status: 'published',
    'privacy.isPublic': true,
    'privacy.passcodeProtected': { $ne: true },
  })
    .sort({ updatedAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    data: {
      experience: doc ? sanitizePublicExperience(doc) : null,
    },
  });
});
