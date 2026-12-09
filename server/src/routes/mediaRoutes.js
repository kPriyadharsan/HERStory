import express, { Router } from 'express';
import {
  completeUpload,
  initUpload,
  listExperienceAssets,
  removeAsset,
  streamMediaAsset,
  uploadChunk,
  uploadSingle,
} from '../controllers/mediaController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

// Streaming endpoint handles both owner cookie auth and public published experience verification
router.get('/:id/stream', streamMediaAsset);

router.use(requireAuth);

router.post('/upload', express.json({ limit: '16mb' }), uploadSingle);
router.post('/uploads/init', initUpload);
router.post('/uploads/chunk', express.json({ limit: '4mb' }), uploadChunk);
router.post('/uploads/complete', completeUpload);
router.get('/assets', listExperienceAssets);
router.delete('/assets/:id', removeAsset);

export default router;
