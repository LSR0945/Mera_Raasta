import { Router } from 'express';
import {
  getFoundationStats,
  listAdminTeachers,
  getAdminTeacherDetail,
  verifyAdminTeacher,
  updateAdminTeacherStatus,
  listAuditLogs,
  listAdminRelationships,
  assignStudentToTeacher,
  reassignOrRemoveAssignment,
  listAdminComplaints,
  getAdminComplaintDetail,
  resolveAdminComplaint,
  listSensitiveContactAccessLogs,
  listAdminEnrollments,
  listAdminDemoBookings,
  getAdminSubjectShortages,
} from '../controllers/admin.controller.js';
import { authenticate, requireSuperAdmin } from '../middleware/auth.js';
import { sanitizeInput } from '../middleware/sanitize.js';

const router = Router();

// All System 13 Admin routes strictly require authenticate + requireSuperAdmin
router.use('/admin', authenticate, requireSuperAdmin);

router.get('/admin/foundation/stats', getFoundationStats);
router.get('/admin/teachers', listAdminTeachers);
router.get('/admin/teachers/:id', getAdminTeacherDetail);
router.patch('/admin/teachers/:id/verify', sanitizeInput, verifyAdminTeacher);
router.patch('/admin/teachers/:id/status', sanitizeInput, updateAdminTeacherStatus);
router.get('/admin/audit-logs', listAuditLogs);

// Phase 4: Relationships, Moderation & Sensitive Data Access Logs
router.get('/admin/relationships', listAdminRelationships);
router.post('/admin/relationships/assign', sanitizeInput, assignStudentToTeacher);
router.post('/admin/relationships/reassign', sanitizeInput, reassignOrRemoveAssignment);
router.get('/admin/complaints', listAdminComplaints);
router.get('/admin/complaints/:id', getAdminComplaintDetail);
router.patch('/admin/complaints/:id/resolve', sanitizeInput, resolveAdminComplaint);
router.get('/admin/contact-access-logs', listSensitiveContactAccessLogs);

// Phase 5: Enrollment Monitoring & Subject Shortage Analytics
router.get('/admin/enrollments', listAdminEnrollments);
router.get('/admin/demo-bookings', listAdminDemoBookings);
router.get('/admin/roadmaps/shortages', getAdminSubjectShortages);

export default router;
