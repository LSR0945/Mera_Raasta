// ===== AI Chat Route =====
import express from 'express';
import { chatStream } from '../controllers/chat.controller.js';
import { authenticate } from '../middleware/auth.js';
import { chatLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.post('/', authenticate, chatLimiter, chatStream);

export default router;
