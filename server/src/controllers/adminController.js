import { pingCloudinaryAccount } from '../config/cloudinary.js';
import { getDatabaseStatus } from '../config/db.js';
import { env } from '../config/env.js';
import {
  deleteAdminChapterVideo,
  getAdminExperienceWorkspace,
  registerAdminChapterVideo,
  requestAdminChapterVideoSignature,
} from '../services/adminMediaService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAdminSystemStatus = asyncHandler(async (req, res) => {
  const dbStatus = getDatabaseStatus();
  const cloudStatus = await pingCloudinaryAccount();

  res.status(200).json({
    success: true,
    data: {
      server: 'connected',
      mongodb: dbStatus.state,
      cloudinary: cloudStatus.status,
      details: {
        mongodbConnected: dbStatus.connected,
        mongodbConfigured: dbStatus.configured,
        cloudinaryConnected: cloudStatus.connected,
        cloudinaryMessage: cloudStatus.message,
        adminAccessMode: req.adminAccessMode || 'none',
        devAdminAccessEnabled: env.devAdminAccess,
        environment: env.nodeEnv,
        limits: {
          maxVideoBytes: env.adminUploadLimits.maxVideoBytes,
          maxVideoDurationSeconds: env.adminUploadLimits.maxVideoDurationSeconds,
          allowedFormats: ['mp4', 'webm'],
        },
      },
      timestamp: new Date().toISOString(),
    },
  });
});

export const getAdminExperience = asyncHandler(async (req, res) => {
  const workspace = await getAdminExperienceWorkspace({
    user: req.user,
    experienceId: typeof req.query.experienceId === 'string' ? req.query.experienceId : '',
  });

  res.status(200).json({
    success: true,
    data: workspace,
  });
});

export const requestAdminVideoSignature = asyncHandler(async (req, res) => {
  const { experienceId, chapterId, mimeType, fileSize, originalFilename } =
    req.body || {};

  const signaturePayload = await requestAdminChapterVideoSignature({
    user: req.user,
    experienceId,
    chapterId,
    mimeType,
    fileSize,
    originalFilename,
  });

  res.status(200).json({
    success: true,
    data: signaturePayload,
  });
});

export const registerAdminVideo = asyncHandler(async (req, res) => {
  const { uploadToken, cloudinaryResult } = req.body || {};

  const result = await registerAdminChapterVideo({
    user: req.user,
    uploadToken,
    cloudinaryResult,
  });

  res.status(201).json({
    success: true,
    data: result,
  });
});

export const removeAdminChapterVideo = asyncHandler(async (req, res) => {
  const experienceId =
    (typeof req.body?.experienceId === 'string' && req.body.experienceId) ||
    (typeof req.query?.experienceId === 'string' && req.query.experienceId) ||
    '';
  const chapterId =
    (typeof req.body?.chapterId === 'string' && req.body.chapterId) ||
    (typeof req.query?.chapterId === 'string' && req.query.chapterId) ||
    '';

  const result = await deleteAdminChapterVideo({
    user: req.user,
    experienceId,
    chapterId,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
});
