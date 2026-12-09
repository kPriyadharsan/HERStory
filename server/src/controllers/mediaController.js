import {
  createSignedUploadAuthorization,
  deleteAssetForOwner,
  getAssetByIdForOwner,
  listAssetsForExperience,
  registerCloudinaryUpload,
  replaceAssetForOwner,
} from '../services/mediaService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const requestSignature = asyncHandler(async (req, res) => {
  const { experienceId, mediaCategory, mimeType, fileSize, originalFilename } =
    req.body || {};

  const signaturePayload = await createSignedUploadAuthorization({
    ownerId: req.user.id,
    experienceId,
    mediaCategory,
    mimeType,
    fileSize,
    originalFilename,
  });

  res.status(200).json({
    success: true,
    data: signaturePayload,
  });
});

export const registerUpload = asyncHandler(async (req, res) => {
  const { uploadToken, cloudinaryResult } = req.body || {};
  const asset = await registerCloudinaryUpload({
    ownerId: req.user.id,
    uploadToken,
    cloudinaryResult,
  });

  res.status(201).json({
    success: true,
    data: { asset },
  });
});

export const getExperienceMedia = asyncHandler(async (req, res) => {
  const assets = await listAssetsForExperience({
    ownerId: req.user.id,
    experienceId: req.params.experienceId,
  });

  res.status(200).json({
    success: true,
    data: { assets },
  });
});

export const getMediaAsset = asyncHandler(async (req, res) => {
  const asset = await getAssetByIdForOwner({
    ownerId: req.user.id,
    assetId: req.params.assetId,
  });

  res.status(200).json({
    success: true,
    data: { asset },
  });
});

export const removeMediaAsset = asyncHandler(async (req, res) => {
  const force = req.query.force === 'true';
  const result = await deleteAssetForOwner({
    ownerId: req.user.id,
    assetId: req.params.assetId,
    force,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const replaceMediaAsset = asyncHandler(async (req, res) => {
  const { uploadToken, cloudinaryResult } = req.body || {};
  const result = await replaceAssetForOwner({
    ownerId: req.user.id,
    assetId: req.params.assetId,
    uploadToken,
    cloudinaryResult,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
});
