import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { Asset } from '../models/Asset.js';
import { Experience } from '../models/Experience.js';
import { ApiError } from '../utils/ApiError.js';
import { assertValidObjectId } from '../utils/validators.js';

const BASE64_DATA_URI_REGEX = /^data:(?:[^;]+)?(?:;[^,]+)*;base64,/i;

async function assertExperienceOwnership(ownerId, experienceId) {
  assertValidObjectId(experienceId, 'experience ID');
  const exp = await Experience.findById(experienceId).select('ownerId').lean();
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

export async function createSignedUploadParams({ ownerId, experienceId, resourceType = 'auto' }) {
  await assertExperienceOwnership(ownerId, experienceId);

  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Cloudinary credentials are not configured on the server yet.',
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }

  const allowedTypes = new Set(['auto', 'image', 'video', 'raw']);
  const safeType = allowedTypes.has(resourceType) ? resourceType : 'auto';
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `ourstory/${ownerId}/${experienceId}`;

  const paramsToSign = {
    folder,
    timestamp,
  };

  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    env.cloudinary.apiSecret
  );

  return {
    cloudName: env.cloudinary.cloudName,
    apiKey: env.cloudinary.apiKey,
    timestamp,
    signature,
    folder,
    resourceType: safeType,
  };
}

export async function registerAssetForExperience({ ownerId, experienceId, payload = {} }) {
  await assertExperienceOwnership(ownerId, experienceId);

  const publicId = typeof payload.publicId === 'string' ? payload.publicId.trim() : '';
  const secureUrl = typeof payload.secureUrl === 'string' ? payload.secureUrl.trim() : '';
  const posterUrl = typeof payload.posterUrl === 'string' ? payload.posterUrl.trim() : '';
  const resourceType = payload.resourceType;

  if (!publicId || !secureUrl) {
    throw new ApiError(400, 'publicId and secureUrl are required.', 'VALIDATION_ERROR');
  }
  if (BASE64_DATA_URI_REGEX.test(secureUrl) || BASE64_DATA_URI_REGEX.test(posterUrl)) {
    throw new ApiError(400, 'Base64 media URLs are not permitted.', 'BASE64_MEDIA_REJECTED');
  }
  if (!['image', 'video', 'audio', 'raw'].includes(resourceType)) {
    throw new ApiError(400, 'Invalid asset resourceType.', 'VALIDATION_ERROR');
  }

  const asset = await Asset.create({
    ownerId,
    experienceId,
    provider: payload.provider || 'cloudinary',
    publicId,
    secureUrl,
    posterUrl,
    resourceType,
    mimeType: typeof payload.mimeType === 'string' ? payload.mimeType.trim() : '',
    width: typeof payload.width === 'number' ? payload.width : null,
    height: typeof payload.height === 'number' ? payload.height : null,
    duration: typeof payload.duration === 'number' ? payload.duration : null,
    bytes: typeof payload.bytes === 'number' ? payload.bytes : null,
  });

  return asset.toObject();
}

export async function listAssetsForExperience({ ownerId, experienceId }) {
  await assertExperienceOwnership(ownerId, experienceId);
  return Asset.find({ ownerId, experienceId }).sort({ createdAt: -1 }).lean();
}

export async function deleteAssetForOwner({ ownerId, assetId }) {
  assertValidObjectId(assetId, 'asset ID');
  const asset = await Asset.findById(assetId);
  if (!asset) {
    throw new ApiError(404, 'Asset not found.', 'ASSET_NOT_FOUND');
  }
  if (asset.ownerId.toString() !== ownerId.toString()) {
    throw new ApiError(403, 'You do not have permission to delete this asset.', 'FORBIDDEN');
  }

  if (asset.provider === 'cloudinary' && isCloudinaryConfigured() && asset.publicId) {
    const cloudResourceType = asset.resourceType === 'audio' ? 'video' : asset.resourceType;
    await cloudinary.uploader.destroy(asset.publicId, {
      resource_type: cloudResourceType,
    });
  }

  await asset.deleteOne();
  return { deleted: true, id: assetId };
}
