import { Router } from 'express';
import {
  getProfile,
  upsertProfile,
  completeOnboarding,
  deleteProfile,
  getBookmarks,
  addBookmark,
  removeBookmark,
} from '../controllers/profile.controller.js';
import { authenticate } from '../middleware/auth.js';
import { sanitizeInput } from '../middleware/sanitize.js';

const router = Router();

// Profile basic CRUD
router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, sanitizeInput, upsertProfile);
router.post('/profile/complete-onboarding', authenticate, sanitizeInput, completeOnboarding);
router.delete('/profile', authenticate, deleteProfile);

// Bookmarks routes
router.get('/profile/bookmarks', authenticate, getBookmarks);
router.post('/profile/bookmarks', authenticate, sanitizeInput, addBookmark);
router.delete('/profile/bookmarks/:type/:refId', authenticate, removeBookmark);

export default router;

