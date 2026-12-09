import { Router } from 'express';
import {
  createExperience,
  deleteExperience,
  getExperience,
  listExperiences,
  updateExperience,
} from '../controllers/experienceController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.post('/', createExperience);
router.get('/', listExperiences);
router.get('/:id', getExperience);
router.put('/:id', updateExperience);
router.delete('/:id', deleteExperience);

export default router;
