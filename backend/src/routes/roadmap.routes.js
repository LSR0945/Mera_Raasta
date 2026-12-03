import { Router } from 'express';
import {
  getMyRoadmap,
  createRoadmap,
  updateNodeProgress,
  generateFromForm,
  updateRoadmap,
  deleteRoadmap,
  generateFromWizard,
  regenerateRoadmap,
} from '../controllers/roadmap.controller.js';
import {
  getNextBestActions,
  refreshNextBestActions,
  dismissAction,
  updateActionStatus,
} from '../controllers/nextBestAction.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { sanitizeInput } from '../middleware/sanitize.js';

const router = Router();

// ─── Static Roadmap Routes (MUST be registered before dynamic :nodeId) ───
router.post('/roadmap/wizard', authenticate, authorize('student'), sanitizeInput, generateFromWizard);
router.post('/roadmap/regenerate', authenticate, authorize('student'), sanitizeInput, regenerateRoadmap);
router.post('/roadmap/generate', authenticate, authorize('student'), sanitizeInput, generateFromForm);

// ─── Dynamic / Parameterized Roadmap Routes ───
router.put('/roadmap/node/:nodeId', authenticate, authorize('student'), sanitizeInput, updateNodeProgress);

// ─── Root Roadmap CRUD Routes ───
router.get('/roadmap', authenticate, authorize('student'), getMyRoadmap);
router.post('/roadmap', authenticate, authorize('student'), sanitizeInput, createRoadmap);
router.put('/roadmap', authenticate, authorize('student'), sanitizeInput, updateRoadmap);
router.delete('/roadmap', authenticate, authorize('student'), deleteRoadmap);

// ─── Next Best Action Routes ───
router.get('/next-best-action', authenticate, authorize('student'), getNextBestActions);
router.post('/next-best-action/refresh', authenticate, authorize('student'), refreshNextBestActions);
router.patch('/next-best-action/:actionIndex/status', authenticate, authorize('student'), sanitizeInput, updateActionStatus);
router.put('/next-best-action/dismiss/:actionIndex', authenticate, authorize('student'), sanitizeInput, dismissAction);

export default router;

