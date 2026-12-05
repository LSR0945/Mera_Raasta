import mongoose from 'mongoose';
import User from '../models/User.js';
import TeacherProfile from '../models/TeacherProfile.js';
import TeacherVerification from '../models/TeacherVerification.js';
import TeacherAvailability from '../models/TeacherAvailability.js';
import StudentProfile from '../models/StudentProfile.js';
import TeacherStudentAssignment from '../models/TeacherStudentAssignment.js';
import StudentContactPermission from '../models/StudentContactPermission.js';
import SensitiveDataAccessLog from '../models/SensitiveDataAccessLog.js';
import ModerationCase from '../models/ModerationCase.js';
import ClassroomRestriction from '../models/ClassroomRestriction.js';
import TeacherDemoBooking from '../models/TeacherDemoBooking.js';
import StudentTeacherEnrollment from '../models/StudentTeacherEnrollment.js';
import TeacherSubjectWaitlist from '../models/TeacherSubjectWaitlist.js';
import AdminAuditLog, { recordAdminAudit } from '../models/AdminAuditLog.js';
import { isMinorStudent } from './classroom.controller.js';
import { AppError, escapeRegex } from '../utils/helpers.js';

// ═══ Real Database Statistics (System 13 Foundation) ═══
// GET /api/v1/admin/foundation/stats
export const getFoundationStats = async (req, res, next) => {
  try {
    const [
      totalStudents,
      totalParents,
      totalMentors,
      totalTeachers,
      verifiedTeachers,
      pendingTeachers,
      rejectedTeachers,
      suspendedTeachers,
      pendingVerifications,
      totalAuditLogs,
      activeAssignments,
      openComplaints,
      activeEnrollments,
      pendingEnrollments,
      pendingDemoBookings,
      waitingWaitlistCount,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'parent' }),
      User.countDocuments({ role: 'mentor' }),
      TeacherProfile.countDocuments({}),
      TeacherProfile.countDocuments({ isVerified: true, verificationStatus: 'verified' }),
      TeacherProfile.countDocuments({ verificationStatus: 'pending_review' }),
      TeacherProfile.countDocuments({ verificationStatus: 'rejected' }),
      TeacherProfile.countDocuments({ accountStatus: 'suspended' }),
      TeacherVerification.countDocuments({ submissionStatus: 'submitted' }),
      AdminAuditLog.countDocuments({}),
      TeacherStudentAssignment.countDocuments({ status: 'active' }),
      ModerationCase.countDocuments({ status: { $in: ['open', 'under_review'] } }),
      StudentTeacherEnrollment.countDocuments({ status: 'ACCEPTED' }),
      StudentTeacherEnrollment.countDocuments({ status: 'PENDING' }),
      TeacherDemoBooking.countDocuments({ status: 'PENDING' }),
      TeacherSubjectWaitlist.countDocuments({ status: 'waiting' }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        stats: {
          users: {
            students: totalStudents,
            parents: totalParents,
            mentors: totalMentors,
            teachers: totalTeachers,
          },
          teachers: {
            total: totalTeachers,
            verified: verifiedTeachers,
            pendingReview: pendingTeachers,
            rejected: rejectedTeachers,
            suspended: suspendedTeachers,
            pendingVerifications,
          },
          activeAssignments,
          openComplaints,
          activeEnrollments,
          pendingEnrollments,
          pendingDemoBookings,
          waitingWaitlistCount,
          auditLogsCount: totalAuditLogs,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Admin Teacher Directory ═══
// GET /api/v1/admin/teachers
export const listAdminTeachers = async (req, res, next) => {
  try {
    const { verificationStatus, accountStatus, search, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (verificationStatus) filter.verificationStatus = String(verificationStatus).trim();
    if (accountStatus) filter.accountStatus = String(accountStatus).trim();
    if (search) {
      const rx = escapeRegex(String(search).trim());
      filter.$or = [
        { displayName: { $regex: rx, $options: 'i' } },
        { highestQualification: { $regex: rx, $options: 'i' } },
        { 'subjects.subjectName': { $regex: rx, $options: 'i' } },
      ];
    }

    const parsedPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const parsedLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 20));
    const skip = (parsedPage - 1) * parsedLimit;

    const [teachers, total] = await Promise.all([
      TeacherProfile.find(filter)
        .populate('user', 'name email isActive isEmailVerified createdAt')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(parsedLimit),
      TeacherProfile.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        teachers,
        pagination: { total, page: parsedPage, pages: Math.ceil(total / parsedLimit) },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Admin Teacher Detail + Private Verification Docs (Audit Logged) ═══
// GET /api/v1/admin/teachers/:id
export const getAdminTeacherDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid teacher ID', 400));
    }

    const teacher = await TeacherProfile.findById(id).populate('user', 'name email phone isActive isEmailVerified');
    if (!teacher) {
      return next(new AppError('Teacher profile not found', 404));
    }

    const [verification, availability] = await Promise.all([
      TeacherVerification.findOne({ teacherProfile: teacher._id }),
      TeacherAvailability.findOne({ teacherProfile: teacher._id }),
    ]);

    await recordAdminAudit({
      actor: req.user._id,
      actorRole: req.user.role,
      action: verification ? 'VIEW_VERIFICATION_DOCS' : 'VIEW_TEACHER',
      targetType: 'TeacherProfile',
      targetId: teacher._id,
      metadata: { displayName: teacher.displayName, hasVerificationDocs: Boolean(verification) },
      req,
      outcome: 'SUCCESS',
    });

    res.status(200).json({
      success: true,
      data: { teacher, verification, availability },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Admin Verify / Reject Teacher ═══
// PATCH /api/v1/admin/teachers/:id/verify
export const verifyAdminTeacher = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid teacher ID', 400));
    }

    const { decision, remarks = '' } = req.body || {};
    if (!['verified', 'rejected'].includes(decision)) {
      return next(new AppError("decision must be 'verified' or 'rejected'", 400));
    }
    const cleanRemarks = String(remarks || '').trim();
    if (decision === 'rejected' && !cleanRemarks) {
      return next(new AppError('Remarks are required when rejecting teacher verification', 400));
    }

    const teacher = await TeacherProfile.findById(id);
    if (!teacher) {
      return next(new AppError('Teacher profile not found', 404));
    }

    teacher.verificationStatus = decision;
    teacher.isVerified = decision === 'verified' && teacher.accountStatus === 'active';
    teacher.verifiedAt = decision === 'verified' ? new Date() : undefined;
    teacher.verifiedBy = req.user._id;
    teacher.verificationRemarks = cleanRemarks;
    await teacher.save();

    await TeacherVerification.findOneAndUpdate(
      { teacherProfile: teacher._id },
      {
        $set: {
          submissionStatus: decision === 'verified' ? 'approved' : 'rejected',
          reviewedAt: new Date(),
          reviewedBy: req.user._id,
          reviewerRemarks: cleanRemarks,
        },
      }
    );

    await recordAdminAudit({
      actor: req.user._id,
      actorRole: req.user.role,
      action: decision === 'verified' ? 'VERIFY_TEACHER' : 'REJECT_TEACHER',
      targetType: 'TeacherProfile',
      targetId: teacher._id,
      metadata: { displayName: teacher.displayName, remarks: cleanRemarks },
      req,
      outcome: 'SUCCESS',
    });

    res.status(200).json({
      success: true,
      message: `Teacher ${decision === 'verified' ? 'verified' : 'rejected'} successfully.`,
      data: { teacher },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Admin Suspend / Reactivate Teacher ═══
// PATCH /api/v1/admin/teachers/:id/status
export const updateAdminTeacherStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid teacher ID', 400));
    }

    const { accountStatus, reason = '' } = req.body || {};
    if (!['active', 'suspended'].includes(accountStatus)) {
      return next(new AppError("accountStatus must be 'active' or 'suspended'", 400));
    }
    const cleanReason = String(reason || '').trim();
    if (!cleanReason) {
      return next(new AppError('A reason is required to suspend or reactivate a teacher account', 400));
    }

    const teacher = await TeacherProfile.findById(id);
    if (!teacher) {
      return next(new AppError('Teacher profile not found', 404));
    }

    teacher.accountStatus = accountStatus;
    if (accountStatus === 'suspended') {
      teacher.isVerified = false;
      teacher.verificationStatus = 'suspended';
    } else if (teacher.verificationStatus === 'suspended') {
      teacher.verificationStatus = teacher.verifiedAt ? 'verified' : 'unverified';
      teacher.isVerified = Boolean(teacher.verifiedAt);
    }
    teacher.verificationRemarks = cleanReason;
    await teacher.save();

    await recordAdminAudit({
      actor: req.user._id,
      actorRole: req.user.role,
      action: accountStatus === 'suspended' ? 'SUSPEND_TEACHER' : 'REACTIVATE_TEACHER',
      targetType: 'TeacherProfile',
      targetId: teacher._id,
      metadata: { displayName: teacher.displayName, reason: cleanReason },
      req,
      outcome: 'SUCCESS',
    });

    res.status(200).json({
      success: true,
      message: `Teacher account marked as ${accountStatus}.`,
      data: { teacher },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Immutable Admin Audit Logs Viewer ═══
// GET /api/v1/admin/audit-logs
export const listAuditLogs = async (req, res, next) => {
  try {
    const { action, outcome, page = 1, limit = 30 } = req.query;
    const filter = {};
    if (action) filter.action = String(action).trim();
    if (outcome) filter.outcome = String(outcome).trim();

    const parsedPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 30));
    const skip = (parsedPage - 1) * parsedLimit;

    const [logs, total] = await Promise.all([
      AdminAuditLog.find(filter)
        .populate('actor', 'name email role')
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(parsedLimit),
      AdminAuditLog.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        logs,
        pagination: { total, page: parsedPage, pages: Math.ceil(total / parsedLimit) },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Bidirectional Teacher-Student Relationships (Phase 4) ═══
// GET /api/v1/admin/relationships
export const listAdminRelationships = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = String(status).trim();

    const assignments = await TeacherStudentAssignment.find(filter)
      .populate('teacherProfile', 'displayName isVerified verificationStatus')
      .populate('student', 'name email role')
      .populate('batch', 'name subject mode')
      .sort({ updatedAt: -1 });

    await recordAdminAudit({
      actor: req.user._id,
      actorRole: req.user.role,
      action: 'VIEW_RELATIONSHIPS',
      targetType: 'TeacherStudentAssignment',
      metadata: { count: assignments.length, status: status || 'all' },
      req,
      outcome: 'SUCCESS',
    });

    res.status(200).json({ success: true, data: { relationships: assignments } });
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/admin/relationships/assign
export const assignStudentToTeacher = async (req, res, next) => {
  try {
    const { teacherProfileId, studentId, subject, batchId = null } = req.body || {};
    if (!mongoose.Types.ObjectId.isValid(teacherProfileId) || !mongoose.Types.ObjectId.isValid(studentId)) {
      return next(new AppError('Valid teacherProfileId and studentId are required', 400));
    }
    const cleanSubject = String(subject || '').trim();
    if (!cleanSubject) {
      return next(new AppError('subject is required', 400));
    }

    const [teacher, student, profile] = await Promise.all([
      TeacherProfile.findById(teacherProfileId),
      User.findById(studentId).select('role parent isActive'),
      StudentProfile.findOne({ user: studentId }),
    ]);

    if (!teacher || !teacher.isVerified || teacher.accountStatus !== 'active') {
      return next(new AppError('Only verified and active teachers can be assigned to students', 400));
    }
    if (!student || student.role !== 'student') {
      return next(new AppError('Valid student account not found', 404));
    }

    const minor = isMinorStudent(profile);
    const consentStatus = minor ? 'pending' : 'not_required';

    const assignment = await TeacherStudentAssignment.create({
      teacherProfile: teacher._id,
      teacherUser: teacher.user,
      student: student._id,
      batch: batchId && mongoose.Types.ObjectId.isValid(batchId) ? batchId : null,
      subject: cleanSubject,
      status: 'active',
      assignedBy: req.user._id,
      isMinor: minor,
      guardianConsentStatus: consentStatus,
    });

    await StudentContactPermission.findOneAndUpdate(
      { teacherUser: teacher.user, student: student._id },
      {
        $setOnInsert: {
          student: student._id,
          teacherUser: teacher.user,
          parentUser: student.parent || null,
          isMinor: minor,
          guardianConsentStatus: consentStatus,
          studentPhoneRevealAllowed: false,
          parentContactRevealAllowed: false,
        },
      },
      { upsert: true, new: true }
    );

    await recordAdminAudit({
      actor: req.user._id,
      actorRole: req.user.role,
      action: 'ASSIGN_STUDENT',
      targetType: 'TeacherStudentAssignment',
      targetId: assignment._id,
      metadata: { teacherProfileId: teacher._id, studentId: student._id, subject: cleanSubject, isMinor: minor },
      req,
      outcome: 'SUCCESS',
    });

    res.status(201).json({ success: true, message: 'Student assigned to verified teacher', data: { assignment } });
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/admin/relationships/reassign
export const reassignOrRemoveAssignment = async (req, res, next) => {
  try {
    const { assignmentId, action = 'reassign', newTeacherProfileId = null, note = '' } = req.body || {};
    if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
      return next(new AppError('Valid assignmentId is required', 400));
    }
    if (!['reassign', 'remove'].includes(action)) {
      return next(new AppError("action must be 'reassign' or 'remove'", 400));
    }
    const cleanNote = String(note || '').trim();
    if (!cleanNote) {
      return next(new AppError('Resolution note is required', 400));
    }

    const existing = await TeacherStudentAssignment.findById(assignmentId);
    if (!existing) {
      return next(new AppError('Assignment not found', 404));
    }

    existing.status = 'removed';
    existing.resolvedAt = new Date();
    existing.resolvedBy = req.user._id;
    existing.resolutionNote = cleanNote;
    await existing.save();

    let newAssignment = null;
    if (action === 'reassign') {
      if (!mongoose.Types.ObjectId.isValid(newTeacherProfileId)) {
        return next(new AppError('Valid newTeacherProfileId is required for reassignment', 400));
      }
      const newTeacher = await TeacherProfile.findById(newTeacherProfileId);
      if (!newTeacher || !newTeacher.isVerified || newTeacher.accountStatus !== 'active') {
        return next(new AppError('Target teacher must be verified and active', 400));
      }

      newAssignment = await TeacherStudentAssignment.create({
        teacherProfile: newTeacher._id,
        teacherUser: newTeacher.user,
        student: existing.student,
        subject: existing.subject,
        status: 'active',
        assignedBy: req.user._id,
        isMinor: existing.isMinor,
        guardianConsentStatus: existing.guardianConsentStatus,
      });

      await StudentContactPermission.findOneAndUpdate(
        { teacherUser: newTeacher.user, student: existing.student },
        {
          $setOnInsert: {
            student: existing.student,
            teacherUser: newTeacher.user,
            isMinor: existing.isMinor,
            guardianConsentStatus: existing.isMinor ? 'pending' : 'not_required',
            studentPhoneRevealAllowed: false,
            parentContactRevealAllowed: false,
          },
        },
        { upsert: true, new: true }
      );
    }

    await recordAdminAudit({
      actor: req.user._id,
      actorRole: req.user.role,
      action: action === 'reassign' ? 'REASSIGN_STUDENT' : 'REMOVE_FROM_CLASS',
      targetType: 'TeacherStudentAssignment',
      targetId: existing._id,
      metadata: {
        studentId: existing.student,
        previousTeacherProfileId: existing.teacherProfile,
        newTeacherProfileId: newAssignment?.teacherProfile || null,
        note: cleanNote,
      },
      req,
      outcome: 'SUCCESS',
    });

    res.status(200).json({
      success: true,
      message: action === 'reassign' ? 'Student reassigned (history preserved)' : 'Student removed from class (academic history preserved)',
      data: { previousAssignment: existing, newAssignment },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Admin Moderation Queue & Complaint Resolution ═══
// GET /api/v1/admin/complaints
export const listAdminComplaints = async (req, res, next) => {
  try {
    const { status, category } = req.query;
    const filter = {};
    if (status) filter.status = String(status).trim();
    if (category) filter.category = String(category).trim();

    const complaints = await ModerationCase.find(filter)
      .populate('reporter', 'name email role')
      .populate('reportedUser', 'name email role')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: { complaints } });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/admin/complaints/:id
export const getAdminComplaintDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid complaint ID', 400));
    }
    const complaint = await ModerationCase.findById(id)
      .populate('reporter', 'name email role')
      .populate('reportedUser', 'name email role')
      .populate('assignment');
    if (!complaint) {
      return next(new AppError('Moderation case not found', 404));
    }
    res.status(200).json({ success: true, data: { complaint } });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/v1/admin/complaints/:id/resolve
export const resolveAdminComplaint = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid complaint ID', 400));
    }
    const { resolutionAction, resolutionNotes = '' } = req.body || {};
    const validActions = ['warning', 'classroom_restriction', 'reassignment', 'account_suspension', 'dismissed'];
    if (!validActions.includes(resolutionAction)) {
      return next(new AppError(`resolutionAction must be one of: ${validActions.join(', ')}`, 400));
    }
    const cleanNotes = String(resolutionNotes || '').trim();
    if (cleanNotes.length < 5) {
      return next(new AppError('resolutionNotes (min 5 characters) are required', 400));
    }

    const complaint = await ModerationCase.findById(id);
    if (!complaint) {
      return next(new AppError('Moderation case not found', 404));
    }

    complaint.status = resolutionAction === 'dismissed' ? 'dismissed' : 'resolved';
    complaint.resolutionAction = resolutionAction;
    complaint.resolutionNotes = cleanNotes;
    complaint.resolvedBy = req.user._id;
    complaint.resolvedAt = new Date();
    await complaint.save();

    if (resolutionAction === 'classroom_restriction') {
      await ClassroomRestriction.create({
        restrictedUser: complaint.reportedUser,
        restrictedBy: req.user._id,
        restrictedByRole: 'admin',
        scope: 'platform_interaction',
        reason: cleanNotes,
        isActive: true,
        canReportSafety: true,
        canContactAdmin: true,
      });
    }

    await recordAdminAudit({
      actor: req.user._id,
      actorRole: req.user.role,
      action:
        resolutionAction === 'warning'
          ? 'ISSUE_WARNING'
          : resolutionAction === 'classroom_restriction'
            ? 'RESTRICT_USER'
            : 'RESOLVE_COMPLAINT',
      targetType: 'ModerationCase',
      targetId: complaint._id,
      metadata: {
        reportedUser: complaint.reportedUser,
        resolutionAction,
        notes: cleanNotes,
      },
      req,
      outcome: 'SUCCESS',
    });

    res.status(200).json({ success: true, message: 'Moderation case resolved', data: { complaint } });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/admin/contact-access-logs
export const listSensitiveContactAccessLogs = async (req, res, next) => {
  try {
    const logs = await SensitiveDataAccessLog.find({})
      .populate('actor', 'name email role')
      .populate('targetStudent', 'name email')
      .sort({ timestamp: -1 })
      .limit(100);
    res.status(200).json({ success: true, data: { logs } });
  } catch (error) {
    next(error);
  }
};

// ═══ Admin Enrollment & Demo Booking Monitoring (Phase 5) ═══
// GET /api/v1/admin/enrollments
export const listAdminEnrollments = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = String(status).trim();

    const enrollments = await StudentTeacherEnrollment.find(filter)
      .populate('student', 'name email')
      .populate('teacherProfile', 'displayName isVerified verificationStatus')
      .sort({ createdAt: -1 })
      .limit(100);

    res.status(200).json({ success: true, data: { enrollments } });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/admin/demo-bookings
export const listAdminDemoBookings = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = String(status).trim();

    const demoBookings = await TeacherDemoBooking.find(filter)
      .populate('student', 'name email')
      .populate('teacherProfile', 'displayName isVerified verificationStatus')
      .sort({ createdAt: -1 })
      .limit(100);

    res.status(200).json({ success: true, data: { demoBookings } });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/admin/roadmaps/shortages
export const getAdminSubjectShortages = async (req, res, next) => {
  try {
    const waitingEntries = await TeacherSubjectWaitlist.find({ status: 'waiting' })
      .populate('student', 'name email')
      .sort({ createdAt: -1 })
      .limit(200);

    const summaryMap = new Map();
    for (const entry of waitingEntries) {
      const key = `${String(entry.subject).trim().toLowerCase()}::${String(entry.state || 'All').trim().toLowerCase()}`;
      if (!summaryMap.has(key)) {
        summaryMap.set(key, {
          subject: entry.subject,
          state: entry.state || 'Unspecified',
          waitingCount: 0,
        });
      }
      summaryMap.get(key).waitingCount += 1;
    }

    const shortages = Array.from(summaryMap.values()).sort((a, b) => b.waitingCount - a.waitingCount);
    res.status(200).json({
      success: true,
      data: {
        shortages,
        waitlistEntries: waitingEntries,
      },
    });
  } catch (error) {
    next(error);
  }
};
