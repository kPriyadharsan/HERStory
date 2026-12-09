import { Router } from 'express';
import {
  getFeaturedPublicExperience,
  getPublicExperience,
  unlockPublicExperience,
} from '../controllers/publicController.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.get('/featured', getFeaturedPublicExperience);
router.get('/experiences/:slug', getPublicExperience);
router.post('/experiences/:slug/unlock', authRateLimiter, unlockPublicExperience);

export default router;
