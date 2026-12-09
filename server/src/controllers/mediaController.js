import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { verifySessionToken } from '../services/authService.js';
import {
  appendUploadChunk,
  completeChunkedUpload,
  deleteAssetForOwner,
  initChunkedUpload,
  listAssetsForExperience,
  resolveAuthorizedMediaStream,
  uploadBase64Single,
} from '../services/mediaService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const uploadSingle = asyncHandler(async (req, res) => {
  const asset = await uploadBase64Single({
    ownerId: req.user.id,
    ...(req.body || {}),
  });
  res.status(201).json({ success: true, data: { asset } });
});

export const initUpload = asyncHandler(async (req, res) => {
  const session = await initChunkedUpload({
    ownerId: req.user.id,
    ...(req.body || {}),
  });
  res.status(201).json({ success: true, data: session });
});

export const uploadChunk = asyncHandler(async (req, res) => {
  const { uploadId, chunkIndex, base64Chunk } = req.body || {};
  const result = await appendUploadChunk({
    ownerId: req.user.id,
    uploadId,
    chunkIndex,
    base64Chunk,
  });
  res.status(200).json({ success: true, data: result });
});

export const completeUpload = asyncHandler(async (req, res) => {
  const { uploadId } = req.body || {};
  const asset = await completeChunkedUpload({
    ownerId: req.user.id,
    uploadId,
  });
  res.status(201).json({ success: true, data: { asset } });
});

export const listExperienceAssets = asyncHandler(async (req, res) => {
  const { experienceId } = req.query;
  const assets = await listAssetsForExperience({
    ownerId: req.user.id,
    experienceId,
  });
  res.status(200).json({ success: true, data: { assets } });
});

export const removeAsset = asyncHandler(async (req, res) => {
  const result = await deleteAssetForOwner({
    ownerId: req.user.id,
    assetId: req.params.id,
  });
  res.status(200).json({ success: true, data: result });
});

export const streamMediaAsset = asyncHandler(async (req, res, next) => {
  let viewerUserId = null;
  const authToken = req.cookies?.[env.authCookieName] || '';
  if (authToken) {
    try {
      const user = await verifySessionToken(authToken);
      viewerUserId = user.id;
    } catch {
      viewerUserId = null;
    }
  }

  const hasUnlockForSlug = (slug) => {
    const viewToken = req.cookies?.[`ourstory_view_${slug}`];
    if (!viewToken) return false;
    try {
      const payload = jwt.verify(viewToken, env.jwtSecret);
      return payload?.slug === slug && payload?.purpose === 'viewer_unlock';
    } catch {
      return false;
    }
  };

  const { statusCode, headers, stream } = await resolveAuthorizedMediaStream({
    assetId: req.params.id,
    viewerUserId,
    hasUnlockForSlug,
    rangeHeader: req.headers.range || '',
  });

  res.status(statusCode);
  for (const [key, value] of Object.entries(headers)) {
    res.setHeader(key, value);
  }

  stream.on('error', (err) => {
    if (!res.headersSent) {
      next(err);
    } else {
      res.destroy(err);
    }
  });

  stream.pipe(res);
});
