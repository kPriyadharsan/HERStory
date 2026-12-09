import { Router } from 'express';
import { getPublicExperience, unlockPublicExperience } from '../controllers/publicController.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.get('/experiences/:slug', getPublicExperience);
router.post('/experiences/:slug/unlock', authRateLimiter, unlockPublicExperience);

export default router;
