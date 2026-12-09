import { Router } from 'express';
import {
  getAdminExperience,
  getAdminSystemStatus,
  registerAdminVideo,
  removeAdminChapterVideo,
  requestAdminVideoSignature,
} from '../controllers/adminController.js';
import {
  requireAdmin,
  requireAdminAllowDegradedDb,
} from '../middleware/authMiddleware.js';
import { requireDatabaseConnection } from '../middleware/dbReadyMiddleware.js';
import { mediaUploadRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.get('/system-status', requireAdminAllowDegradedDb, getAdminSystemStatus);

router.use(requireDatabaseConnection, requireAdmin);

router.get('/experience', getAdminExperience);
router.post('/media/video-signature', mediaUploadRateLimiter, requestAdminVideoSignature);
router.post('/media/register-video', mediaUploadRateLimiter, registerAdminVideo);
router.delete('/media/video', removeAdminChapterVideo);

export default router;
