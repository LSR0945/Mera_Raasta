import { Router } from 'express';
import {
  getStageRecommendedTeachers,
  joinSubjectWaitlist,
  listMyWaitlist,
  cancelWaitlistEntry,
  createDemoBooking,
  listMyDemoBookings,
  cancelMyDemoBooking,
  requestEnrollment,
  listMyEnrollments,
  cancelMyEnrollment,
  listTeacherDemoBookings,
  respondToDemoBooking,
  listTeacherEnrollments,
  respondToEnrollment,
  submitVerifiedTeacherReview,
} from '../controllers/enrollment.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { sanitizeInput } from '../middleware/sanitize.js';

const router = Router();

// Student Roadmap Matching & Waitlist
router.get('/roadmap/recommended-teachers', authenticate, authorize('student'), getStageRecommendedTeachers);
router.post('/enrollments/waitlist', authenticate, authorize('student'), sanitizeInput, joinSubjectWaitlist);
router.get('/enrollments/waitlist', authenticate, authorize('student'), listMyWaitlist);
router.delete('/enrollments/waitlist/:id', authenticate, authorize('student'), cancelWaitlistEntry);

// Student Demo Bookings & Enrollments (always start PENDING)
router.post('/enrollments/demo-bookings', authenticate, authorize('student'), sanitizeInput, createDemoBooking);
router.get('/enrollments/demo-bookings', authenticate, authorize('student'), listMyDemoBookings);
router.patch('/enrollments/demo-bookings/:id/cancel', authenticate, authorize('student'), cancelMyDemoBooking);

router.post('/enrollments', authenticate, authorize('student'), sanitizeInput, requestEnrollment);
router.get('/enrollments', authenticate, authorize('student'), listMyEnrollments);
router.patch('/enrollments/:id/cancel', authenticate, authorize('student'), cancelMyEnrollment);

// Verified-Enrollment Review
router.post('/teachers/:id/reviews', authenticate, authorize('student'), sanitizeInput, submitVerifiedTeacherReview);

// Teacher Approval & Lifecycle Controls
router.get('/teacher/demo-bookings', authenticate, authorize('teacher'), listTeacherDemoBookings);
router.patch('/teacher/demo-bookings/:id/respond', authenticate, authorize('teacher'), sanitizeInput, respondToDemoBooking);
router.get('/teacher/enrollments', authenticate, authorize('teacher'), listTeacherEnrollments);
router.patch('/teacher/enrollments/:id/respond', authenticate, authorize('teacher'), sanitizeInput, respondToEnrollment);

export default router;
