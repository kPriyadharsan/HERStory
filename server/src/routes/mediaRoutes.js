import { Router } from 'express';
import {
  getExperienceMedia,
  getMediaAsset,
  registerUpload,
  removeMediaAsset,
  replaceMediaAsset,
  requestSignature,
} from '../controllers/mediaController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { mediaUploadRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.use(requireAuth);

router.post('/signature', mediaUploadRateLimiter, requestSignature);
router.post('/register', mediaUploadRateLimiter, registerUpload);
router.get('/experience/:experienceId', getExperienceMedia);
router.get('/:assetId', getMediaAsset);
router.delete('/:assetId', removeMediaAsset);
router.post('/:assetId/replace', mediaUploadRateLimiter, replaceMediaAsset);

export default router;
