import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { deleteAssetsForExperience } from './mediaService.js';
import { Experience } from '../models/Experience.js';
import { ApiError } from '../utils/ApiError.js';
import { buildDefaultExperienceDocument } from '../utils/defaultExperience.js';
import {
  assertValidObjectId,
  sanitizeExperiencePayload,
  slugifyText,
  validateSlugOrThrow,
} from '../utils/validators.js';

async function resolveUniqueSlug(desiredSlug, excludeId = null) {
  let candidate = slugifyText(desiredSlug);
  validateSlugOrThrow(candidate);

  const query = excludeId ? { slug: candidate, _id: { $ne: excludeId } } : { slug: candidate };
  const exists = await Experience.exists(query);
  if (!exists) {
    return candidate;
  }

  const suffix = crypto.randomBytes(3).toString('hex');
  candidate = `${candidate}-${suffix}`;
  return candidate;
}

export async function listExperiencesByOwner(ownerId) {
  return Experience.find({ ownerId }).sort({ updatedAt: -1 }).lean();
}

export async function createExperienceForOwner(ownerId, rawBody = {}) {
  const sanitized = sanitizeExperiencePayload(rawBody);
  const title = sanitized.title || 'Untitled Editorial Story';
  const slug = sanitized.slug
    ? await (async () => {
        const taken = await Experience.exists({ slug: sanitized.slug });
        if (taken) {
          throw new ApiError(409, `Slug "${sanitized.slug}" is already taken.`, 'SLUG_TAKEN');
        }
        return sanitized.slug;
      })()
    : await resolveUniqueSlug(title);

  const baseDoc = buildDefaultExperienceDocument({
    ownerId,
    title,
    slug,
    overrides: {
      ...sanitized,
      ownerId,
      title,
      slug,
    },
  });

  if (baseDoc.status === 'published' && !baseDoc.publishedAt) {
    baseDoc.publishedAt = new Date();
  }

  const created = await Experience.create(baseDoc);
  return created.toObject();
}

async function findOwnedExperienceDoc(ownerId, experienceId) {
  assertValidObjectId(experienceId, 'experience ID');

  const doc = await Experience.findById(experienceId);
  if (!doc) {
    throw new ApiError(404, 'Experience not found.', 'EXPERIENCE_NOT_FOUND');
  }

  if (doc.ownerId.toString() !== ownerId.toString()) {
    throw new ApiError(
      403,
      'You do not have permission to access or modify this experience.',
      'FORBIDDEN_EXPERIENCE_ACCESS'
    );
  }

  return doc;
}

export async function getExperienceByIdForOwner(ownerId, experienceId) {
  const doc = await findOwnedExperienceDoc(ownerId, experienceId);
  return doc.toObject();
}

function hasAssignedMediaRef(ref) {
  if (!ref || typeof ref !== 'object') return false;
  const url = typeof ref.url === 'string' ? ref.url.trim() : '';
  const assetId = typeof ref.assetId === 'string' ? ref.assetId.trim() : '';
  const isPlaceholder = assetId.toLowerCase().startsWith('placeholder-') && !url;
  return Boolean(url || (assetId && !isPlaceholder));
}

function validatePublishReadiness(doc) {
  const details = [];
  if (!doc.title || !String(doc.title).trim()) {
    details.push({ field: 'title', message: 'Experience title is required before publishing.' });
  }
  if (!Array.isArray(doc.chapters) || doc.chapters.length < 1 || doc.chapters.length > 10) {
    details.push({ field: 'chapters', message: 'Experience must contain 1 to 10 chapters.' });
  } else {
    doc.chapters.forEach((ch, idx) => {
      if (!ch.title || !String(ch.title).trim()) {
        details.push({
          field: `chapters.${idx}.title`,
          message: `Chapter ${idx + 1} requires a title before publishing.`,
        });
      }
      if (!hasAssignedMediaRef(ch.primaryMedia)) {
        details.push({
          field: `chapters.${idx}.primaryMedia`,
          message: `Chapter ${idx + 1} ("${ch.title || `Scene ${idx + 1}`}") requires an uploaded photo or video before publishing.`,
        });
      }
    });
  }

  if (details.length > 0) {
    throw new ApiError(
      400,
      details[0].message,
      'PUBLISH_VALIDATION_FAILED',
      details
    );
  }
}

export async function updateExperienceForOwner(ownerId, experienceId, rawBody = {}) {
  const doc = await findOwnedExperienceDoc(ownerId, experienceId);
  const sanitized = sanitizeExperiencePayload(rawBody);

  if (sanitized.slug && sanitized.slug !== doc.slug) {
    const taken = await Experience.exists({
      slug: sanitized.slug,
      _id: { $ne: doc._id },
    });
    if (taken) {
      throw new ApiError(409, `Slug "${sanitized.slug}" is already taken.`, 'SLUG_TAKEN');
    }
    doc.slug = sanitized.slug;
  }

  const nestedSubdocs = [
    'recipient',
    'branding',
    'theme',
    'navigation',
    'preloader',
    'hero',
    'music',
    'effects',
    'ending',
  ];

  for (const key of nestedSubdocs) {
    if (sanitized[key] && typeof sanitized[key] === 'object') {
      doc[key] = {
        ...(doc[key]?.toObject ? doc[key].toObject() : doc[key] || {}),
        ...sanitized[key],
      };
    }
  }

  if (sanitized.privacy && typeof sanitized.privacy === 'object') {
    const currentPrivacy = doc.privacy?.toObject ? doc.privacy.toObject() : doc.privacy || {};
    const nextVisibility = ['draft', 'unlisted', 'public'].includes(sanitized.privacy.visibility)
      ? sanitized.privacy.visibility
      : currentPrivacy.visibility || 'draft';

    const nextPrivacy = {
      ...currentPrivacy,
      visibility: nextVisibility,
      isPublic: nextVisibility === 'public',
      ...(typeof sanitized.privacy.passcodeProtected === 'boolean'
        ? { passcodeProtected: sanitized.privacy.passcodeProtected }
        : {}),
    };

    if (typeof sanitized.privacy.passcode === 'string' && sanitized.privacy.passcode.trim()) {
      nextPrivacy.passcodeHash = await bcrypt.hash(sanitized.privacy.passcode.trim(), 10);
      nextPrivacy.passcodeProtected = true;
    } else if (sanitized.privacy.passcodeProtected === false) {
      nextPrivacy.passcodeHash = null;
    }
    doc.privacy = nextPrivacy;
  }

  if (typeof sanitized.title === 'string') {
    doc.title = sanitized.title;
  }
  if (Array.isArray(sanitized.chapters)) {
    doc.chapters = sanitized.chapters;
  }
  if (Array.isArray(sanitized.gallery)) {
    doc.gallery = sanitized.gallery;
  }
  if (sanitized.status === 'published' || sanitized.status === 'draft') {
    doc.status = sanitized.status;
    if (sanitized.status === 'published') {
      doc.publishedAt = doc.publishedAt || new Date();
      if (!doc.privacy.visibility || doc.privacy.visibility === 'draft') {
        doc.privacy.visibility = sanitized.privacy?.isPublic ? 'public' : 'unlisted';
      }
      doc.privacy.isPublic = doc.privacy.visibility === 'public';
    } else {
      doc.privacy.visibility = 'draft';
      doc.privacy.isPublic = false;
    }
  }

  await doc.save();
  const obj = doc.toObject();
  if (obj.privacy) {
    delete obj.privacy.passcodeHash;
  }
  return obj;
}

export async function publishExperienceForOwner(ownerId, experienceId, options = {}) {
  const doc = await findOwnedExperienceDoc(ownerId, experienceId);

  validatePublishReadiness(doc);

  const requestedSlug =
    typeof options.slug === 'string' && options.slug.trim()
      ? options.slug.trim().toLowerCase()
      : doc.slug || doc.title;

  const uniqueSlug = await resolveUniqueSlug(requestedSlug, doc._id);
  const visibility =
    options.visibility === 'public'
      ? 'public'
      : options.visibility === 'unlisted'
        ? 'unlisted'
        : doc.privacy?.visibility === 'public'
          ? 'public'
          : 'unlisted';

  doc.slug = uniqueSlug;
  doc.status = 'published';
  doc.publishedAt = new Date();
  doc.privacy = {
    ...(doc.privacy?.toObject ? doc.privacy.toObject() : doc.privacy || {}),
    visibility,
    isPublic: visibility === 'public',
  };

  await doc.save();
  const obj = doc.toObject();
  if (obj.privacy) {
    delete obj.privacy.passcodeHash;
  }

  return {
    experience: obj,
    sharePath: `/e/${obj.slug}`,
  };
}

export async function unpublishExperienceForOwner(ownerId, experienceId) {
  const doc = await findOwnedExperienceDoc(ownerId, experienceId);
  doc.status = 'draft';
  doc.privacy = {
    ...(doc.privacy?.toObject ? doc.privacy.toObject() : doc.privacy || {}),
    visibility: 'draft',
    isPublic: false,
  };

  await doc.save();
  const obj = doc.toObject();
  if (obj.privacy) {
    delete obj.privacy.passcodeHash;
  }

  return { experience: obj };
}

export async function deleteExperienceForOwner(ownerId, experienceId) {
  const doc = await findOwnedExperienceDoc(ownerId, experienceId);
  await deleteAssetsForExperience(ownerId, doc._id);
  await doc.deleteOne();
  return { deleted: true, id: doc._id.toString() };
}
