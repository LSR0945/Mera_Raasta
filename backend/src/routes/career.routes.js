import { Router } from 'express';
import {
  getAllCareers,
  getCareerBySlug,
  getCareerById,
  compareCareers,
  getRecommendations,
  refreshRecommendations,
  getRecommendationHistory,
  simulateCareerPath,
  checkEligibility,
} from '../controllers/career.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { sanitizeInput } from '../middleware/sanitize.js';

const router = Router();

// Static & Special feature routes (registered before dynamic :slug or :id)
router.get('/careers', getAllCareers);
router.get('/careers/compare', compareCareers);
router.post('/careers/simulate', authenticate, authorize('student'), sanitizeInput, simulateCareerPath);
router.post('/careers/eligibility-check', authenticate, authorize('student'), sanitizeInput, checkEligibility);

// Recommendation routes
router.get('/careers/recommendations', authenticate, authorize('student'), getRecommendations);
router.post('/careers/recommendations/refresh', authenticate, authorize('student'), refreshRecommendations);
router.get('/careers/recommendations/history', authenticate, authorize('student'), getRecommendationHistory);

// Dynamic parameter routes
router.get('/careers/detail/:id', getCareerById);
router.get('/careers/:slug', getCareerBySlug);

export default router;

