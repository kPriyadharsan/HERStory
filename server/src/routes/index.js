import { Router } from 'express';
import { isDatabaseConnected } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import authRoutes from './authRoutes.js';
import experienceRoutes from './experienceRoutes.js';
import healthRoutes from './healthRoutes.js';
import mediaRoutes from './mediaRoutes.js';
import publicRoutes from './publicRoutes.js';

function requireDatabaseConnection(_req, _res, next) {
  if (!isDatabaseConnected()) {
    return next(
      new ApiError(
        503,
        'Database connection is not ready. Please try again shortly.',
        'DATABASE_UNAVAILABLE'
      )
    );
  }
  return next();
}

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', requireDatabaseConnection, authRoutes);
router.use('/experiences', requireDatabaseConnection, experienceRoutes);
router.use('/media', requireDatabaseConnection, mediaRoutes);
router.use('/public', requireDatabaseConnection, publicRoutes);

export default router;
