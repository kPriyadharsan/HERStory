import { Router } from 'express';
import authRoutes from './authRoutes.js';
import experienceRoutes from './experienceRoutes.js';
import healthRoutes from './healthRoutes.js';
import mediaRoutes from './mediaRoutes.js';
import publicRoutes from './publicRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/experiences', experienceRoutes);
router.use('/media', mediaRoutes);
router.use('/public', publicRoutes);

export default router;
