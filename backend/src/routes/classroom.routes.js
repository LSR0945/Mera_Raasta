import { Router } from 'express';
import {
  listMyBatches,
  createBatch,
  updateBatch,
  listAssignedStudents,
  getAssignedStudentDetail,
  addClassroomNote,
  revealAssignedStudentContact,
  requestStudentRemovalOrReassignment,
  restrictStudentFromClassroom,
  forbidTeacherDeleteStudent,
  updateGuardianConsent,
  submitModerationReport,
  listMyModerationReports,
} from '../controllers/classroom.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { sanitizeInput } from '../middleware/sanitize.js';

const router = Router();

// Teacher classroom & assigned students routes
router.get('/teacher/classroom/batches', authenticate, authorize('teacher'), listMyBatches);
router.post('/teacher/classroom/batches', authenticate, authorize('teacher'), sanitizeInput, createBatch);
router.patch('/teacher/classroom/batches/:batchId', authenticate, authorize('teacher'), sanitizeInput, updateBatch);

router.get('/teacher/classroom/students', authenticate, authorize('teacher'), listAssignedStudents);
router.get('/teacher/classroom/students/:studentId', authenticate, authorize('teacher'), getAssignedStudentDetail);
router.post('/teacher/classroom/students/:studentId/notes', authenticate, authorize('teacher'), sanitizeInput, addClassroomNote);
router.post('/teacher/classroom/students/:studentId/reveal-contact', authenticate, authorize('teacher'), sanitizeInput, revealAssignedStudentContact);
router.post('/teacher/classroom/students/:studentId/request-removal', authenticate, authorize('teacher'), sanitizeInput, requestStudentRemovalOrReassignment);
router.post('/teacher/classroom/students/:studentId/restrict', authenticate, authorize('teacher'), sanitizeInput, restrictStudentFromClassroom);
router.delete('/teacher/classroom/students/:studentId', authenticate, authorize('teacher'), forbidTeacherDeleteStudent);

// Parent guardian consent route for minors
router.post('/parent/children/:childId/guardian-consent', authenticate, authorize('parent'), sanitizeInput, updateGuardianConsent);

// Safety & Moderation reporting (never blocked by classroom restrictions)
router.post('/moderation/reports', authenticate, sanitizeInput, submitModerationReport);
router.get('/moderation/my-reports', authenticate, listMyModerationReports);

export default router;
