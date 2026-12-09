import {
  createSignedUploadParams,
  deleteAssetForOwner,
  listAssetsForExperience,
  registerAssetForExperience,
} from '../services/mediaService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getUploadSignature = asyncHandler(async (req, res) => {
  const { experienceId, resourceType } = req.body || {};
  const data = await createSignedUploadParams({
    ownerId: req.user.id,
    experienceId,
    resourceType,
  });
  res.status(200).json({ success: true, data });
});

export const createAssetRecord = asyncHandler(async (req, res) => {
  const { experienceId, ...payload } = req.body || {};
  const asset = await registerAssetForExperience({
    ownerId: req.user.id,
    experienceId,
    payload,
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
