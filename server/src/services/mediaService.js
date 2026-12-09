import {
  deleteGridFSFile,
  getGridFSBucket,
  writeBufferToGridFS,
} from '../config/gridfs.js';
import { Asset } from '../models/Asset.js';
import { Experience } from '../models/Experience.js';
import { MediaUploadChunk } from '../models/MediaUploadChunk.js';
import { MediaUploadSession } from '../models/MediaUploadSession.js';
import { ApiError } from '../utils/ApiError.js';
import { assertValidObjectId } from '../utils/validators.js';

const MAX_UPLOAD_BYTES = 150 * 1024 * 1024; // 150 MB
const BASE64_PREFIX_REGEX = /^data:([^;]+);base64,/i;
const STRICT_BASE64_REGEX = /^[A-Za-z0-9+/]+={0,2}$/;

export const ALLOWED_MIME_MAP = Object.freeze({
  'image/jpeg': { resourceType: 'image', format: 'jpg', canonicalMime: 'image/jpeg' },
  'image/jpg': { resourceType: 'image', format: 'jpg', canonicalMime: 'image/jpeg' },
  'image/png': { resourceType: 'image', format: 'png', canonicalMime: 'image/png' },
  'image/webp': { resourceType: 'image', format: 'webp', canonicalMime: 'image/webp' },
  'video/mp4': { resourceType: 'video', format: 'mp4', canonicalMime: 'video/mp4' },
  'video/webm': { resourceType: 'video', format: 'webm', canonicalMime: 'video/webm' },
  'audio/mpeg': { resourceType: 'audio', format: 'mp3', canonicalMime: 'audio/mpeg' },
  'audio/mp3': { resourceType: 'audio', format: 'mp3', canonicalMime: 'audio/mpeg' },
  'audio/wav': { resourceType: 'audio', format: 'wav', canonicalMime: 'audio/wav' },
  'audio/x-wav': { resourceType: 'audio', format: 'wav', canonicalMime: 'audio/wav' },
  'audio/aac': { resourceType: 'audio', format: 'aac', canonicalMime: 'audio/aac' },
  'audio/mp4': { resourceType: 'audio', format: 'aac', canonicalMime: 'audio/mp4' },
  'audio/x-m4a': { resourceType: 'audio', format: 'aac', canonicalMime: 'audio/mp4' },
});

export function serializeAsset(assetDoc) {
  const obj = assetDoc.toObject ? assetDoc.toObject() : { ...assetDoc };
  const id = obj._id.toString();
  return {
    ...obj,
    _id: id,
    id,
    streamUrl: `/api/media/${id}/stream`,
  };
}

function validateMimeType(mimeType, base64Data = '') {
  let rawMime = typeof mimeType === 'string' ? mimeType.trim().toLowerCase() : '';
  if (!rawMime && typeof base64Data === 'string') {
    const prefixMatch = BASE64_PREFIX_REGEX.exec(base64Data.trim());
    if (prefixMatch?.[1]) {
      rawMime = prefixMatch[1].trim().toLowerCase();
    }
  }

  const descriptor = ALLOWED_MIME_MAP[rawMime];
  if (!descriptor) {
    throw new ApiError(
      400,
      `Unsupported media MIME type "${rawMime || 'unknown'}". Allowed: JPEG, PNG, WEBP, MP4, WebM, MP3, WAV, AAC.`,
      'UNSUPPORTED_MEDIA_TYPE'
    );
  }
  return descriptor;
}

export function decodeBase64ToBuffer(base64Input) {
  if (typeof base64Input !== 'string' || !base64Input.trim()) {
    throw new ApiError(400, 'Base64 payload is required.', 'INVALID_BASE64');
  }

  const stripped = base64Input
    .trim()
    .replace(BASE64_PREFIX_REGEX, '')
    .replace(/\s+/g, '');

  if (!stripped || stripped.length % 4 !== 0 || !STRICT_BASE64_REGEX.test(stripped)) {
    throw new ApiError(400, 'Invalid Base64 encoding.', 'INVALID_BASE64');
  }

  const buffer = Buffer.from(stripped, 'base64');
  if (!buffer.length) {
    throw new ApiError(400, 'Decoded media buffer is empty.', 'EMPTY_MEDIA_BUFFER');
  }

  return buffer;
}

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

async function validateReplaceTarget(ownerId, experienceId, replaceAssetId) {
  if (!replaceAssetId) return null;
  assertValidObjectId(replaceAssetId, 'replaceAssetId');
  const existing = await Asset.findById(replaceAssetId);
  if (!existing) {
    throw new ApiError(404, 'Asset to replace not found.', 'ASSET_NOT_FOUND');
  }
  if (
    existing.ownerId.toString() !== ownerId.toString() ||
    existing.experienceId.toString() !== experienceId.toString()
  ) {
    throw new ApiError(
      403,
      'You do not have permission to replace this asset.',
      'FORBIDDEN_MEDIA_ACCESS'
    );
  }
  return existing;
}

function sanitizeFilename(filename, fallbackExt) {
  const raw = typeof filename === 'string' && filename.trim() ? filename.trim() : `upload.${fallbackExt}`;
  return raw.replace(/[/\\?%*:|"<>]/g, '_').slice(0, 240);
}

function parseOptionalNumber(val) {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0 ? val : null;
}

async function saveOrReplaceAsset({
  ownerId,
  experienceId,
  replaceTarget,
  gridfsFileId,
  filename,
  resourceType,
  mimeType,
  format,
  bytes,
  width,
  height,
  duration,
}) {
  if (replaceTarget) {
    const oldGridfsId = replaceTarget.gridfsFileId;
    replaceTarget.gridfsFileId = gridfsFileId;
    replaceTarget.filename = filename;
    replaceTarget.resourceType = resourceType;
    replaceTarget.mimeType = mimeType;
    replaceTarget.format = format;
    replaceTarget.bytes = bytes;
    replaceTarget.width = width;
    replaceTarget.height = height;
    replaceTarget.duration = duration;
    await replaceTarget.save();
    await deleteGridFSFile(oldGridfsId);
    return serializeAsset(replaceTarget);
  }

  const created = await Asset.create({
    ownerId,
    experienceId,
    provider: 'gridfs',
    gridfsFileId,
    filename,
    resourceType,
    mimeType,
    format,
    bytes,
    width,
    height,
    duration,
  });

  return serializeAsset(created);
}

export async function uploadBase64Single({
  ownerId,
  experienceId,
  filename,
  mimeType,
  base64Data,
  width,
  height,
  duration,
  replaceAssetId = null,
}) {
  await assertExperienceOwnership(ownerId, experienceId);
  const replaceTarget = await validateReplaceTarget(ownerId, experienceId, replaceAssetId);

  const descriptor = validateMimeType(mimeType, base64Data);
  const buffer = decodeBase64ToBuffer(base64Data);

  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new ApiError(413, 'Media file exceeds maximum allowed size.', 'PAYLOAD_TOO_LARGE');
  }

  const safeFilename = sanitizeFilename(filename, descriptor.format);
  const gridfsFileId = await writeBufferToGridFS({
    buffer,
    filename: safeFilename,
    contentType: descriptor.canonicalMime,
    metadata: {
      ownerId: ownerId.toString(),
      experienceId: experienceId.toString(),
      resourceType: descriptor.resourceType,
      format: descriptor.format,
    },
  });

  return saveOrReplaceAsset({
    ownerId,
    experienceId,
    replaceTarget,
    gridfsFileId,
    filename: safeFilename,
    resourceType: descriptor.resourceType,
    mimeType: descriptor.canonicalMime,
    format: descriptor.format,
    bytes: buffer.length,
    width: parseOptionalNumber(width),
    height: parseOptionalNumber(height),
    duration: parseOptionalNumber(duration),
  });
}

export async function initChunkedUpload({
  ownerId,
  experienceId,
  filename,
  mimeType,
  totalChunks,
  totalBytes,
  width,
  height,
  duration,
  replaceAssetId = null,
}) {
  await assertExperienceOwnership(ownerId, experienceId);
  await validateReplaceTarget(ownerId, experienceId, replaceAssetId);

  const descriptor = validateMimeType(mimeType);
  if (
    !Number.isInteger(totalChunks) ||
    totalChunks < 1 ||
    totalChunks > 500 ||
    typeof totalBytes !== 'number' ||
    totalBytes < 1 ||
    totalBytes > MAX_UPLOAD_BYTES
  ) {
    throw new ApiError(400, 'Invalid chunked upload dimensions.', 'INVALID_UPLOAD_SESSION');
  }

  const safeFilename = sanitizeFilename(filename, descriptor.format);
  const session = await MediaUploadSession.create({
    ownerId,
    experienceId,
    replaceAssetId: replaceAssetId || null,
    filename: safeFilename,
    mimeType: descriptor.canonicalMime,
    resourceType: descriptor.resourceType,
    format: descriptor.format,
    totalChunks,
    totalBytes,
    width: parseOptionalNumber(width),
    height: parseOptionalNumber(height),
    duration: parseOptionalNumber(duration),
  });

  return {
    uploadId: session._id.toString(),
    totalChunks: session.totalChunks,
    resourceType: session.resourceType,
    format: session.format,
  };
}

export async function appendUploadChunk({
  ownerId,
  uploadId,
  chunkIndex,
  base64Chunk,
}) {
  assertValidObjectId(uploadId, 'uploadId');
  const session = await MediaUploadSession.findById(uploadId);
  if (!session) {
    throw new ApiError(404, 'Upload session not found or expired.', 'UPLOAD_SESSION_NOT_FOUND');
  }
  if (session.ownerId.toString() !== ownerId.toString()) {
    throw new ApiError(403, 'Forbidden upload session access.', 'FORBIDDEN_MEDIA_ACCESS');
  }
  if (!Number.isInteger(chunkIndex) || chunkIndex < 0 || chunkIndex >= session.totalChunks) {
    throw new ApiError(400, 'Invalid chunkIndex.', 'INVALID_CHUNK_INDEX');
  }

  const buffer = decodeBase64ToBuffer(base64Chunk);

  await MediaUploadChunk.findOneAndUpdate(
    { sessionId: session._id, chunkIndex },
    {
      $set: {
        data: buffer,
        bytes: buffer.length,
        expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000),
      },
    },
    { upsert: true, new: true }
  );

  await MediaUploadSession.updateOne(
    { _id: session._id },
    { $addToSet: { receivedChunks: chunkIndex } }
  );

  return {
    uploadId: session._id.toString(),
    chunkIndex,
    bytes: buffer.length,
  };
}

export async function completeChunkedUpload({ ownerId, uploadId }) {
  assertValidObjectId(uploadId, 'uploadId');
  const session = await MediaUploadSession.findById(uploadId);
  if (!session) {
    throw new ApiError(404, 'Upload session not found or expired.', 'UPLOAD_SESSION_NOT_FOUND');
  }
  if (session.ownerId.toString() !== ownerId.toString()) {
    throw new ApiError(403, 'Forbidden upload session access.', 'FORBIDDEN_MEDIA_ACCESS');
  }

  const receivedSet = new Set(session.receivedChunks || []);
  for (let i = 0; i < session.totalChunks; i += 1) {
    if (!receivedSet.has(i)) {
      throw new ApiError(
        400,
        `Upload incomplete: missing chunk ${i} of ${session.totalChunks}.`,
        'INCOMPLETE_UPLOAD'
      );
    }
  }

  const replaceTarget = await validateReplaceTarget(
    ownerId,
    session.experienceId,
    session.replaceAssetId
  );

  const bucket = getGridFSBucket();
  const uploadStream = bucket.openUploadStream(session.filename, {
    contentType: session.mimeType,
    metadata: {
      ownerId: ownerId.toString(),
      experienceId: session.experienceId.toString(),
      resourceType: session.resourceType,
      format: session.format,
    },
  });

  let assembledBytes = 0;
  const gridfsFileId = await new Promise((resolve, reject) => {
    uploadStream.on('error', reject);
    uploadStream.on('finish', () => resolve(uploadStream.id));

    (async () => {
      try {
        const cursor = MediaUploadChunk.find({ sessionId: session._id })
          .sort({ chunkIndex: 1 })
          .cursor();

        for await (const chunk of cursor) {
          assembledBytes += chunk.data.length;
          if (!uploadStream.write(chunk.data)) {
            await new Promise((resDrain) => uploadStream.once('drain', resDrain));
          }
        }
        uploadStream.end();
      } catch (err) {
        uploadStream.destroy(err);
        reject(err);
      }
    })();
  });

  await Promise.all([
    MediaUploadChunk.deleteMany({ sessionId: session._id }),
    MediaUploadSession.deleteOne({ _id: session._id }),
  ]);

  return saveOrReplaceAsset({
    ownerId,
    experienceId: session.experienceId,
    replaceTarget,
    gridfsFileId,
    filename: session.filename,
    resourceType: session.resourceType,
    mimeType: session.mimeType,
    format: session.format,
    bytes: assembledBytes,
    width: session.width,
    height: session.height,
    duration: session.duration,
  });
}

export async function listAssetsForExperience({ ownerId, experienceId }) {
  await assertExperienceOwnership(ownerId, experienceId);
  const assets = await Asset.find({ ownerId, experienceId })
    .sort({ createdAt: -1 })
    .lean();
  return assets.map(serializeAsset);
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

  await deleteGridFSFile(asset.gridfsFileId);
  await asset.deleteOne();
  return { deleted: true, id: assetId };
}

export async function deleteAssetsForExperience(ownerId, experienceId) {
  const assets = await Asset.find({ ownerId, experienceId }).lean();
  for (const asset of assets) {
    await deleteGridFSFile(asset.gridfsFileId);
  }
  await Asset.deleteMany({ ownerId, experienceId });
}

export async function resolveAuthorizedMediaStream({
  assetId,
  viewerUserId = null,
  hasUnlockForSlug = () => false,
  rangeHeader = '',
}) {
  assertValidObjectId(assetId, 'asset ID');
  const asset = await Asset.findById(assetId).lean();
  if (!asset) {
    throw new ApiError(404, 'Media asset not found.', 'ASSET_NOT_FOUND');
  }

  const isOwner =
    viewerUserId && asset.ownerId.toString() === viewerUserId.toString();

  if (!isOwner) {
    const exp = await Experience.findById(asset.experienceId)
      .select('status slug privacy.passcodeProtected')
      .lean();

    const isPublished = exp && exp.status === 'published';
    const unlocked = !exp?.privacy?.passcodeProtected || hasUnlockForSlug(exp.slug);

    if (!isPublished || !unlocked) {
      if (!viewerUserId) {
        throw new ApiError(401, 'Authentication required to view private media.', 'UNAUTHORIZED');
      }
      throw new ApiError(403, 'You do not have permission to access this media.', 'FORBIDDEN');
    }
  }

  const bucket = getGridFSBucket();
  const gridFile = await bucket.find({ _id: asset.gridfsFileId }).next();
  if (!gridFile) {
    throw new ApiError(404, 'Stored binary file not found in GridFS.', 'GRIDFS_FILE_NOT_FOUND');
  }

  const fileLength = gridFile.length;

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
    if (!match) {
      throw new ApiError(416, 'Invalid Range header.', 'RANGE_NOT_SATISFIABLE');
    }

    let start = match[1] ? Number(match[1]) : 0;
    let end = match[2] ? Number(match[2]) : fileLength - 1;

    if (!match[1] && match[2]) {
      const suffixLength = Number(match[2]);
      start = Math.max(0, fileLength - suffixLength);
      end = fileLength - 1;
    }

    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < 0 ||
      end >= fileLength ||
      start > end
    ) {
      throw new ApiError(416, 'Requested byte range is out of bounds.', 'RANGE_NOT_SATISFIABLE');
    }

    const chunkSize = end - start + 1;
    const stream = bucket.openDownloadStream(asset.gridfsFileId, {
      start,
      end: end + 1, // GridFSBucket end offset is exclusive
    });

    return {
      statusCode: 206,
      headers: {
        'Content-Type': asset.mimeType,
        'Content-Range': `bytes ${start}-${end}/${fileLength}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': String(chunkSize),
        'Cache-Control': 'private, max-age=3600',
      },
      stream,
    };
  }

  const stream = bucket.openDownloadStream(asset.gridfsFileId);
  return {
    statusCode: 200,
    headers: {
      'Content-Type': asset.mimeType,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(fileLength),
      'Cache-Control': 'private, max-age=3600',
    },
    stream,
  };
}
