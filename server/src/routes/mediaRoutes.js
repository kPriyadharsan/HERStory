import { Router } from 'express';
import {
  createAssetRecord,
  getUploadSignature,
  listExperienceAssets,
  removeAsset,
} from '../controllers/mediaController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.post('/signature', getUploadSignature);
router.post('/assets', createAssetRecord);
router.get('/assets', listExperienceAssets);
router.delete('/assets/:id', removeAsset);

export default router;
