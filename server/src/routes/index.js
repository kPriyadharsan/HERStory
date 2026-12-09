import { Router } from 'express';
import authRoutes from './authRoutes.js';
import experienceRoutes from './experienceRoutes.js';
import healthRoutes from './healthRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/experiences', experienceRoutes);

export default router;
