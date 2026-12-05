import { Router } from 'express';
import { body } from 'express-validator';
import { register, login, logout, refreshToken, getMe, updateProfile, changePassword, verifyEmail, resendVerification, checkVerificationStatus } from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.js';
import { sanitizeInput } from '../middleware/sanitize.js';
import { authenticate } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/auth/register', authLimiter, sanitizeInput, [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('role').optional().isIn(['student', 'parent', 'mentor', 'teacher']).withMessage('Invalid role. Admin registration is prohibited.'),
], validate, register);

router.post('/auth/register-teacher', authLimiter, sanitizeInput, [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
], validate, (req, res, next) => {
  if (req.body?.role !== undefined && req.body.role !== 'teacher') {
    return res.status(400).json({ success: false, message: 'Invalid role for teacher registration' });
  }
  req.body.role = 'teacher';
  return register(req, res, next);
});

router.post('/auth/login', authLimiter, sanitizeInput, [
  body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
], validate, login);

router.get('/auth/verify-email', authLimiter, verifyEmail);
router.post('/auth/verify-email', authLimiter, verifyEmail);
router.get('/auth/verification-status', checkVerificationStatus);
router.post('/auth/verification-status', sanitizeInput, checkVerificationStatus);
router.post('/auth/resend-verification', authLimiter, sanitizeInput, [
  body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
], validate, resendVerification);

router.post('/auth/logout', authenticate, logout);
router.post('/auth/refresh', refreshToken);
router.get('/auth/me', authenticate, getMe);
router.put('/auth/profile', authenticate, sanitizeInput, updateProfile);
router.put('/auth/change-password', authenticate, sanitizeInput, [
  body('currentPassword').notEmpty().withMessage('Current password required'),
  body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
], validate, changePassword);

router.post('/auth/change-password', authLimiter, sanitizeInput, [
  body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
  body('currentPassword').notEmpty().withMessage('Current password required'),
  body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
], validate, changePassword);

export default router;
