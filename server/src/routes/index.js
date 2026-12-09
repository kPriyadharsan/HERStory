import { Router } from 'express';
import { requireDatabaseConnection } from '../middleware/dbReadyMiddleware.js';
import adminRoutes from './adminRoutes.js';
import authRoutes from './authRoutes.js';
import experienceRoutes from './experienceRoutes.js';
import healthRoutes from './healthRoutes.js';
import mediaRoutes from './mediaRoutes.js';
import publicRoutes from './publicRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/admin', adminRoutes);
router.use('/auth', requireDatabaseConnection, authRoutes);
router.use('/experiences', requireDatabaseConnection, experienceRoutes);
router.use('/media', requireDatabaseConnection, mediaRoutes);
router.use('/public', requireDatabaseConnection, publicRoutes);

export default router;
