import {
  createExperienceForOwner,
  deleteExperienceForOwner,
  getExperienceByIdForOwner,
  listExperiencesByOwner,
  publishExperienceForOwner,
  unpublishExperienceForOwner,
  updateExperienceForOwner,
} from '../services/experienceService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createExperience = asyncHandler(async (req, res) => {
  const experience = await createExperienceForOwner(req.user.id, req.body);
  res.status(201).json({
    success: true,
    data: { experience },
  });
});

export const listExperiences = asyncHandler(async (req, res) => {
  const experiences = await listExperiencesByOwner(req.user.id);
  res.status(200).json({
    success: true,
    data: { experiences },
  });
});

export const getExperience = asyncHandler(async (req, res) => {
  const experience = await getExperienceByIdForOwner(req.user.id, req.params.id);
  res.status(200).json({
    success: true,
    data: { experience },
  });
});

export const updateExperience = asyncHandler(async (req, res) => {
  const experience = await updateExperienceForOwner(
    req.user.id,
    req.params.id,
    req.body
  );
  res.status(200).json({
    success: true,
    data: { experience },
  });
});

export const publishExperience = asyncHandler(async (req, res) => {
  const result = await publishExperienceForOwner(
    req.user.id,
    req.params.id,
    req.body || {}
  );
  res.status(200).json({
    success: true,
    data: result,
  });
});

export const unpublishExperience = asyncHandler(async (req, res) => {
  const result = await unpublishExperienceForOwner(req.user.id, req.params.id);
  res.status(200).json({
    success: true,
    data: result,
  });
});

export const deleteExperience = asyncHandler(async (req, res) => {
  const result = await deleteExperienceForOwner(req.user.id, req.params.id);
  res.status(200).json({
    success: true,
    data: result,
  });
});
