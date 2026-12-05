import { Router } from 'express';
import {
  listTeachers,
  getTeacherPublicProfile,
  getTeacherReviews,
  getMyTeacherProfile,
  updateMyTeacherProfile,
  updateMyTeacherAvailability,
  submitMyTeacherVerification,
} from '../controllers/teacher.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { sanitizeInput } from '../middleware/sanitize.js';

const router = Router();

// Teacher self-management routes (MUST come before /teachers/:id)
router.get('/teachers/me/profile', authenticate, authorize('teacher'), getMyTeacherProfile);
router.put('/teachers/me/profile', authenticate, authorize('teacher'), sanitizeInput, updateMyTeacherProfile);
router.put('/teachers/me/availability', authenticate, authorize('teacher'), sanitizeInput, updateMyTeacherAvailability);
router.post('/teachers/me/verification', authenticate, authorize('teacher'), sanitizeInput, submitMyTeacherVerification);

// Public / Student discovery routes (strictly sanitized — zero private ID docs or personal contacts)
router.get('/teachers', listTeachers);
router.get('/teachers/:id/reviews', getTeacherReviews);
router.get('/teachers/:id', getTeacherPublicProfile);

export default router;
