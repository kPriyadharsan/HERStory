import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import {
  destroyCloudinaryAsset,
  getCloudinaryCredentials,
  isCloudinaryConfigured,
  normalizeCloudinaryError,
  signCloudinaryUpload,
  verifyCloudinaryResponseSignature,
} from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { Asset } from '../models/Asset.js';
import { Experience } from '../models/Experience.js';
import { ApiError } from '../utils/ApiError.js';
import { assertValidObjectId } from '../utils/validators.js';

const CATEGORY_CONFIG = Object.freeze({
  image: {
    folderSegment: 'images',
    cloudinaryResourceType: 'image',
    allowedFormats: new Set(['jpg', 'jpeg', 'png', 'webp']),
    allowedMimes: new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']),
    maxBytesKey: 'imageBytes',
  },
  video: {
    folderSegment: 'videos',
    cloudinaryResourceType: 'video',
    allowedFormats: new Set(['mp4', 'webm']),
    allowedMimes: new Set(['video/mp4', 'video/webm']),
    maxBytesKey: 'videoBytes',
  },
  audio: {
    folderSegment: 'audio',
    cloudinaryResourceType: 'video', // Cloudinary handles audio under resource_type = 'video'
    allowedFormats: new Set(['mp3', 'wav', 'aac', 'm4a']),
    allowedMimes: new Set([
      'audio/mpeg',
      'audio/mp3',
      'audio/wav',
      'audio/x-wav',
      'audio/aac',
      'audio/mp4',
      'audio/x-m4a',
    ]),
    maxBytesKey: 'audioBytes',
  },
});

export function serializeAsset(assetDoc) {
  const obj = assetDoc.toObject ? assetDoc.toObject() : { ...assetDoc };
  const id = obj._id.toString();
  return {
    ...obj,
    _id: id,
    id,
    filename: obj.originalFilename || obj.publicId?.split('/').pop() || 'asset',
    bytes: obj.fileSize,
    streamUrl: obj.secureUrl || '',
  };
}

async function assertExperienceOwnership(ownerId, experienceId) {
  assertValidObjectId(experienceId, 'experience ID');
  const exp = await Experience.findById(experienceId);
  if (!exp) {
    throw new ApiError(404, 'Experience not found.', 'EXPERIENCE_NOT_FOUND');
  }
  if (exp.ownerId.toString() !== ownerId.toString()) {
    throw new ApiError(
      403,
      'You do not have permission to manage media for this experience.',
      'FORBIDDEN_MEDIA_ACCESS'
    );
  }
  return exp;
}

function resolveCategoryConfig(mediaCategory, mimeType) {
  const cat = typeof mediaCategory === 'string' ? mediaCategory.trim().toLowerCase() : '';
  const config = CATEGORY_CONFIG[cat];
  if (!config) {
    throw new ApiError(
      400,
      'Invalid media category. Must be image, video, or audio.',
      'INVALID_MEDIA_CATEGORY'
    );
  }

  const normalizedMime = typeof mimeType === 'string' ? mimeType.trim().toLowerCase() : '';
  if (!config.allowedMimes.has(normalizedMime)) {
    throw new ApiError(
      400,
      `MIME type "${normalizedMime || 'unknown'}" is not allowed for ${cat} uploads.`,
      'UNSUPPORTED_MIME_TYPE'
    );
  }

  return { mediaCategory: cat, normalizedMime, config };
}

export async function createSignedUploadAuthorization({
  ownerId,
  experienceId,
  mediaCategory,
  mimeType,
  fileSize,
  originalFilename = '',
}) {
  await assertExperienceOwnership(ownerId, experienceId);

  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Cloudinary credentials are not configured on the server (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).',
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }

  const { mediaCategory: category, normalizedMime, config } = resolveCategoryConfig(
    mediaCategory,
    mimeType
  );

  const maxBytes = env.uploadLimits[config.maxBytesKey];
  if (typeof fileSize !== 'number' || !Number.isFinite(fileSize) || fileSize < 1) {
    throw new ApiError(400, 'Valid fileSize is required.', 'INVALID_FILE_SIZE');
  }
  if (fileSize > maxBytes) {
    throw new ApiError(
      413,
      `File exceeds maximum ${category} upload limit (${Math.round(maxBytes / (1024 * 1024))} MB).`,
      'FILE_TOO_LARGE'
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `ourstory/${ownerId}/${experienceId}/${config.folderSegment}`;
  const uniqueId = `${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}`;
  const publicId = `${folder}/${uniqueId}`;

  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();

  // Signed upload parameters: Cloudinary prepends `folder` when `folder` + short `public_id` are sent
  const signature = signCloudinaryUpload(
    {
      folder,
      public_id: uniqueId,
      timestamp,
    },
    apiSecret
  );

  const uploadToken = jwt.sign(
    {
      purpose: 'cloudinary_upload',
      sub: ownerId.toString(),
      experienceId: experienceId.toString(),
      mediaCategory: category,
      cloudinaryResourceType: config.cloudinaryResourceType,
      folder,
      publicId,
      mimeType: normalizedMime,
      originalFilename: String(originalFilename || '').slice(0, 240),
    },
    env.jwtSecret,
    { expiresIn: '15m' }
  );

  return {
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder,
    uploadPublicId: uniqueId,
    publicId,
    resourceType: config.cloudinaryResourceType,
    mediaCategory: category,
    maxBytes,
    uploadToken,
  };
}

function verifyAndParseUploadResult({ ownerId, uploadToken, cloudinaryResult }) {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Cloudinary credentials are not configured on the server.',
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }

  if (!uploadToken || typeof uploadToken !== 'string') {
    throw new ApiError(400, 'Signed uploadToken is required.', 'MISSING_UPLOAD_TOKEN');
  }

  let intent;
  try {
    intent = jwt.verify(uploadToken, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Upload authorization token is invalid or expired.', 'INVALID_UPLOAD_TOKEN');
  }

  if (
    intent?.purpose !== 'cloudinary_upload' ||
    intent?.sub !== ownerId.toString()
  ) {
    throw new ApiError(403, 'Upload authorization does not belong to current user.', 'FORBIDDEN_MEDIA_ACCESS');
  }

  if (!cloudinaryResult || typeof cloudinaryResult !== 'object') {
    throw new ApiError(400, 'Cloudinary upload result payload is required.', 'INVALID_UPLOAD_RESULT');
  }

  const publicId = String(cloudinaryResult.public_id || '').trim();
  const numericVersion = Number(cloudinaryResult.version);
  const signature = String(cloudinaryResult.signature || '').trim();
  const secureUrl = String(cloudinaryResult.secure_url || '').trim();
  const cloudinaryAssetId = String(cloudinaryResult.asset_id || '').trim();
  const format = String(cloudinaryResult.format || '').trim().toLowerCase();
  const reportedResourceType = String(cloudinaryResult.resource_type || '').trim().toLowerCase();
  const bytes = Number(cloudinaryResult.bytes);

  // Reject client-supplied arbitrary publicIds, folders, or URLs that don't match backend intent
  if (!publicId || publicId !== intent.publicId) {
    throw new ApiError(
      403,
      'Uploaded public_id does not match authorized upload target.',
      'PUBLIC_ID_MISMATCH'
    );
  }

  if (!Number.isFinite(numericVersion) || numericVersion <= 0) {
    throw new ApiError(
      400,
      'Cloudinary upload version is missing or invalid.',
      'INVALID_CLOUDINARY_VERSION'
    );
  }

  const { cloudName, apiSecret } = getCloudinaryCredentials();
  const expectedUrlPrefix = `https://res.cloudinary.com/${cloudName}/`;
  if (!secureUrl.startsWith(expectedUrlPrefix)) {
    throw new ApiError(
      400,
      'Uploaded secure_url does not originate from the configured Cloudinary account.',
      'INVALID_CLOUDINARY_URL'
    );
  }

  const signatureValid = verifyCloudinaryResponseSignature(
    { publicId, version: Math.floor(numericVersion), signature },
    apiSecret
  );
  if (!signatureValid) {
    throw new ApiError(
      403,
      'Cloudinary response signature verification failed.',
      'INVALID_CLOUDINARY_SIGNATURE'
    );
  }

  const config = CATEGORY_CONFIG[intent.mediaCategory];
  if (!config) {
    throw new ApiError(400, 'Invalid upload category.', 'INVALID_MEDIA_CATEGORY');
  }

  if (reportedResourceType && reportedResourceType !== config.cloudinaryResourceType) {
    throw new ApiError(
      400,
      `Uploaded Cloudinary resource_type "${reportedResourceType}" does not match expected "${config.cloudinaryResourceType}".`,
      'RESOURCE_TYPE_MISMATCH'
    );
  }

  if (format && !config.allowedFormats.has(format)) {
    throw new ApiError(
      400,
      `Uploaded format "${format}" is not allowed for ${intent.mediaCategory}.`,
      'UNSUPPORTED_MEDIA_FORMAT'
    );
  }

  const maxBytes = env.uploadLimits[config.maxBytesKey];
  if (!Number.isFinite(bytes) || bytes < 1 || bytes > maxBytes) {
    throw new ApiError(400, 'Uploaded asset size is invalid or exceeds limits.', 'INVALID_FILE_SIZE');
  }

  const width =
    typeof cloudinaryResult.width === 'number' && Number.isFinite(cloudinaryResult.width)
      ? cloudinaryResult.width
      : null;
  const height =
    typeof cloudinaryResult.height === 'number' && Number.isFinite(cloudinaryResult.height)
      ? cloudinaryResult.height
      : null;
  const duration =
    typeof cloudinaryResult.duration === 'number' && Number.isFinite(cloudinaryResult.duration)
      ? cloudinaryResult.duration
      : null;

  return {
    intent,
    publicId,
    cloudinaryAssetId,
    secureUrl,
    version: Math.floor(numericVersion),
    format: format || (intent.mediaCategory === 'audio' ? 'mp3' : intent.mediaCategory === 'video' ? 'mp4' : 'jpg'),
    fileSize: bytes,
    width,
    height,
    duration,
    originalFilename:
      String(cloudinaryResult.original_filename || intent.originalFilename || publicId.split('/').pop() || 'upload').slice(0, 240),
  };
}

export async function registerCloudinaryUpload({
  ownerId,
  uploadToken,
  cloudinaryResult,
}) {
  const verified = verifyAndParseUploadResult({
    ownerId,
    uploadToken,
    cloudinaryResult,
  });

  await assertExperienceOwnership(ownerId, verified.intent.experienceId);

  // Prevent duplicate Asset records for the same publicId
  const existing = await Asset.findOne({
    ownerId,
    experienceId: verified.intent.experienceId,
    publicId: verified.publicId,
  });
  if (existing) {
    return serializeAsset(existing);
  }

  try {
    const created = await Asset.create({
      ownerId,
      experienceId: verified.intent.experienceId,
      provider: 'cloudinary',
      cloudinaryAssetId: verified.cloudinaryAssetId,
      publicId: verified.publicId,
      secureUrl: verified.secureUrl,
      resourceType: verified.intent.mediaCategory,
      format: verified.format,
      originalFilename: verified.originalFilename,
      mimeType: verified.intent.mimeType,
      fileSize: verified.fileSize,
      width: verified.width,
      height: verified.height,
      duration: verified.duration,
      version: verified.version,
      folder: verified.intent.folder,
    });

    return serializeAsset(created);
  } catch (err) {
    // Handle concurrent duplicate registration cleanly
    if (err?.code === 11000) {
      const concurrentExisting = await Asset.findOne({
        ownerId,
        experienceId: verified.intent.experienceId,
        publicId: verified.publicId,
      });
      if (concurrentExisting) {
        return serializeAsset(concurrentExisting);
      }
    }
    throw err;
  }
}

export async function listAssetsForExperience({ ownerId, experienceId }) {
  await assertExperienceOwnership(ownerId, experienceId);
  const assets = await Asset.find({ ownerId, experienceId })
    .sort({ createdAt: -1 })
    .lean();
  return assets.map(serializeAsset);
}

export async function getAssetByIdForOwner({ ownerId, assetId }) {
  assertValidObjectId(assetId, 'asset ID');
  const asset = await Asset.findById(assetId).lean();
  if (!asset) {
    throw new ApiError(404, 'Asset not found.', 'ASSET_NOT_FOUND');
  }
  if (asset.ownerId.toString() !== ownerId.toString()) {
    throw new ApiError(403, 'You do not have permission to access this asset.', 'FORBIDDEN_MEDIA_ACCESS');
  }
  return serializeAsset(asset);
}

function findAssetReferencesInExperience(experienceDoc, assetId, publicId = '') {
  const refs = [];
  const matchesRef = (ref) => {
    if (!ref || typeof ref !== 'object') return false;
    const refAssetId = ref.assetId ? String(ref.assetId) : '';
    return refAssetId === String(assetId) || (publicId && refAssetId === publicId);
  };

  (experienceDoc.chapters || []).forEach((ch, idx) => {
    if (matchesRef(ch.primaryMedia)) refs.push(`Chapter ${idx + 1} primary media`);
    if (matchesRef(ch.heroPreviewMedia)) refs.push(`Chapter ${idx + 1} hero preview`);
    if (matchesRef(ch.posterMedia)) refs.push(`Chapter ${idx + 1} poster`);
    (ch.gallery || []).forEach((g, gIdx) => {
      if (matchesRef(g)) refs.push(`Chapter ${idx + 1} gallery frame ${gIdx + 1}`);
    });
  });

  (experienceDoc.gallery || []).forEach((g, idx) => {
    if (matchesRef(g)) refs.push(`Experience gallery frame ${idx + 1}`);
  });

  if (matchesRef(experienceDoc.music)) refs.push('Background music');
  if (matchesRef(experienceDoc.ending?.finalMedia)) refs.push('Ending keepsake media');

  return refs;
}

function unlinkOrReplaceAssetInExperience(experienceDoc, oldAssetId, oldPublicId, replacement = null) {
  const matchesRef = (ref) => {
    if (!ref || typeof ref !== 'object') return false;
    const refAssetId = ref.assetId ? String(ref.assetId) : '';
    return refAssetId === String(oldAssetId) || (oldPublicId && refAssetId === oldPublicId);
  };

  const applyReplacement = (ref) => {
    if (!replacement) return null;
    return {
      ...(ref?.toObject ? ref.toObject() : ref || {}),
      assetId: replacement._id.toString(),
      kind: replacement.resourceType,
      format: replacement.format,
      url: replacement.secureUrl,
      posterAssetId: '',
      posterUrl: '',
    };
  };

  let modified = false;

  (experienceDoc.chapters || []).forEach((ch, idx) => {
    if (matchesRef(ch.primaryMedia)) {
      ch.primaryMedia = replacement
        ? applyReplacement(ch.primaryMedia)
        : {
            assetId: `placeholder-ch-${idx + 1}`,
            kind: ch.primaryMedia?.kind || 'image',
            format: ch.primaryMedia?.kind === 'video' ? 'mp4' : 'jpg',
            url: '',
            objectFit: ch.primaryMedia?.objectFit || 'cover',
            objectPosition: ch.primaryMedia?.objectPosition || 'center',
            cropScale: ch.primaryMedia?.cropScale || 1,
          };
      modified = true;
    }
    if (matchesRef(ch.heroPreviewMedia)) {
      ch.heroPreviewMedia = replacement ? applyReplacement(ch.heroPreviewMedia) : null;
      modified = true;
    }
    if (matchesRef(ch.posterMedia)) {
      ch.posterMedia = replacement ? applyReplacement(ch.posterMedia) : null;
      modified = true;
    }
    if (Array.isArray(ch.gallery)) {
      const nextGallery = replacement
        ? ch.gallery.map((g) => (matchesRef(g) ? { ...(g.toObject ? g.toObject() : g), assetId: replacement._id.toString(), kind: replacement.resourceType === 'video' ? 'video' : 'image', format: replacement.format, url: replacement.secureUrl } : g))
        : ch.gallery.filter((g) => !matchesRef(g));
      if (replacement ? ch.gallery.some(matchesRef) : nextGallery.length !== ch.gallery.length) {
        ch.gallery = nextGallery;
        modified = true;
      }
    }
  });

  if (Array.isArray(experienceDoc.gallery)) {
    const nextExpGallery = replacement
      ? experienceDoc.gallery.map((g) => (matchesRef(g) ? { ...(g.toObject ? g.toObject() : g), assetId: replacement._id.toString(), kind: replacement.resourceType === 'video' ? 'video' : 'image', format: replacement.format, url: replacement.secureUrl } : g))
      : experienceDoc.gallery.filter((g) => !matchesRef(g));
    if (replacement ? experienceDoc.gallery.some(matchesRef) : nextExpGallery.length !== experienceDoc.gallery.length) {
      experienceDoc.gallery = nextExpGallery;
      modified = true;
    }
  }

  if (matchesRef(experienceDoc.music)) {
    if (replacement && replacement.resourceType === 'audio') {
      experienceDoc.music.assetId = replacement._id.toString();
      experienceDoc.music.url = replacement.secureUrl;
      experienceDoc.music.format = ['mp3', 'wav', 'aac'].includes(replacement.format)
        ? replacement.format
        : 'mp3';
    } else {
      experienceDoc.music.assetId = '';
      experienceDoc.music.url = '';
      experienceDoc.music.enabled = false;
    }
    modified = true;
  }

  if (matchesRef(experienceDoc.ending?.finalMedia)) {
    experienceDoc.ending.finalMedia = replacement
      ? applyReplacement(experienceDoc.ending.finalMedia)
      : null;
    modified = true;
  }

  return modified;
}

export async function deleteAssetForOwner(
  { ownerId, assetId, force = false },
  { destroyRemote = destroyCloudinaryAsset } = {}
) {
  assertValidObjectId(assetId, 'asset ID');
  const asset = await Asset.findById(assetId);
  if (!asset) {
    throw new ApiError(404, 'Asset not found.', 'ASSET_NOT_FOUND');
  }
  if (asset.ownerId.toString() !== ownerId.toString()) {
    throw new ApiError(403, 'You do not have permission to delete this asset.', 'FORBIDDEN_MEDIA_ACCESS');
  }

  const experience = await Experience.findById(asset.experienceId);
  let references = [];
  if (experience) {
    references = findAssetReferencesInExperience(experience, asset._id, asset.publicId);
    if (references.length > 0 && !force) {
      throw new ApiError(
        409,
        `Asset is currently used in: ${references.join(', ')}. Confirm deletion to unlink it safely.`,
        'ASSET_IN_USE',
        { references }
      );
    }
  }

  // Delete from Cloudinary BEFORE mutating MongoDB so a remote outage leaves DB state consistent
  if (asset.provider === 'cloudinary' && asset.publicId && isCloudinaryConfigured()) {
    try {
      await destroyRemote(asset.publicId, asset.resourceType);
    } catch (err) {
      throw normalizeCloudinaryError(
        err,
        'Failed to delete asset from Cloudinary. Database records were left intact.',
        'CLOUDINARY_DESTROY_FAILED'
      );
    }
  }

  if (experience && references.length > 0 && force) {
    const modified = unlinkOrReplaceAssetInExperience(
      experience,
      asset._id,
      asset.publicId,
      null
    );
    if (modified) {
      await experience.save();
    }
  }

  await asset.deleteOne();
  return { deleted: true, id: assetId.toString() };
}

export async function replaceAssetForOwner(
  { ownerId, assetId, uploadToken, cloudinaryResult },
  { destroyRemote = destroyCloudinaryAsset } = {}
) {
  assertValidObjectId(assetId, 'asset ID');
  const oldAsset = await Asset.findById(assetId);
  if (!oldAsset) {
    throw new ApiError(404, 'Asset to replace not found.', 'ASSET_NOT_FOUND');
  }
  if (oldAsset.ownerId.toString() !== ownerId.toString()) {
    throw new ApiError(403, 'You do not have permission to replace this asset.', 'FORBIDDEN_MEDIA_ACCESS');
  }

  // Step 1 & 2: Verify the new upload before altering old asset or references
  const verified = verifyAndParseUploadResult({
    ownerId,
    uploadToken,
    cloudinaryResult,
  });

  if (verified.intent.experienceId !== oldAsset.experienceId.toString()) {
    throw new ApiError(
      400,
      'Replacement upload must belong to the same experience.',
      'EXPERIENCE_MISMATCH'
    );
  }

  const experience = await assertExperienceOwnership(ownerId, oldAsset.experienceId.toString());

  // Register new Asset document (or reuse if retried idempotently)
  let newAssetDoc = await Asset.findOne({
    ownerId,
    experienceId: oldAsset.experienceId,
    publicId: verified.publicId,
  });

  if (!newAssetDoc) {
    newAssetDoc = await Asset.create({
      ownerId,
      experienceId: oldAsset.experienceId,
      provider: 'cloudinary',
      cloudinaryAssetId: verified.cloudinaryAssetId,
      publicId: verified.publicId,
      secureUrl: verified.secureUrl,
      resourceType: verified.intent.mediaCategory,
      format: verified.format,
      originalFilename: verified.originalFilename,
      mimeType: verified.intent.mimeType,
      fileSize: verified.fileSize,
      width: verified.width,
      height: verified.height,
      duration: verified.duration,
      version: verified.version,
      folder: verified.intent.folder,
    });
  }

  // Step 3: Update all Experience references from oldAsset -> newAsset
  const updatedRefs = unlinkOrReplaceAssetInExperience(
    experience,
    oldAsset._id,
    oldAsset.publicId,
    newAssetDoc
  );
  if (updatedRefs) {
    try {
      await experience.save();
    } catch (err) {
      await newAssetDoc.deleteOne().catch(() => {});
      throw err;
    }
  }

  // Step 4: Verify no references to oldAsset remain before deleting old asset
  const remainingRefs = findAssetReferencesInExperience(
    experience,
    oldAsset._id,
    oldAsset.publicId
  );

  let oldAssetDeleted = false;
  if (remainingRefs.length === 0) {
    if (oldAsset.provider === 'cloudinary' && oldAsset.publicId && isCloudinaryConfigured()) {
      try {
        await destroyRemote(oldAsset.publicId, oldAsset.resourceType);
      } catch (err) {
        console.warn('[media] Old Cloudinary asset cleanup warning:', err.message);
      }
    }
    await oldAsset.deleteOne();
    oldAssetDeleted = true;
  }

  return {
    asset: serializeAsset(newAssetDoc),
    replacedAssetId: oldAsset._id.toString(),
    oldAssetDeleted,
  };
}

export async function deleteAssetsForExperience(
  ownerId,
  experienceId,
  { destroyRemote = destroyCloudinaryAsset } = {}
) {
  const assets = await Asset.find({ ownerId, experienceId }).lean();
  for (const asset of assets) {
    if (asset.provider === 'cloudinary' && asset.publicId && isCloudinaryConfigured()) {
      try {
        await destroyRemote(asset.publicId, asset.resourceType);
      } catch (err) {
        console.warn('[media] Cloudinary cleanup warning on experience delete:', err.message);
      }
    }
  }
  await Asset.deleteMany({ ownerId, experienceId });
}
