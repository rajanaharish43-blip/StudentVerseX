import { Router } from 'express';
import { getAiStatus, handleAiChat } from '../controllers/aiController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/status', getAiStatus);
router.post('/chat', requireAuth, handleAiChat);

export default router;
