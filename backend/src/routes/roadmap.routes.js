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
import { authenticate } from '../middleware/auth.js';
import { sanitizeInput } from '../middleware/sanitize.js';

const router = Router();

// ─── Static Roadmap Routes (MUST be registered before dynamic :nodeId) ───
router.post('/roadmap/wizard', authenticate, sanitizeInput, generateFromWizard);
router.post('/roadmap/regenerate', authenticate, sanitizeInput, regenerateRoadmap);
router.post('/roadmap/generate', authenticate, sanitizeInput, generateFromForm);

// ─── Dynamic / Parameterized Roadmap Routes ───
router.put('/roadmap/node/:nodeId', authenticate, updateNodeProgress);

// ─── Root Roadmap CRUD Routes ───
router.get('/roadmap', authenticate, getMyRoadmap);
router.post('/roadmap', authenticate, sanitizeInput, createRoadmap);
router.put('/roadmap', authenticate, sanitizeInput, updateRoadmap);
router.delete('/roadmap', authenticate, deleteRoadmap);

// ─── Next Best Action Routes ───
router.get('/next-best-action', authenticate, getNextBestActions);
router.post('/next-best-action/refresh', authenticate, refreshNextBestActions);
router.patch('/next-best-action/:actionIndex/status', authenticate, updateActionStatus);
router.put('/next-best-action/dismiss/:actionIndex', authenticate, dismissAction);

export default router;

