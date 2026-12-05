import mongoose from 'mongoose';
import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import Roadmap from '../models/Roadmap.js';
import TeacherProfile from '../models/TeacherProfile.js';
import ClassBatch from '../models/ClassBatch.js';
import TeacherStudentAssignment from '../models/TeacherStudentAssignment.js';
import StudentContactPermission from '../models/StudentContactPermission.js';
import SensitiveDataAccessLog from '../models/SensitiveDataAccessLog.js';
import ModerationCase from '../models/ModerationCase.js';
import ClassroomRestriction from '../models/ClassroomRestriction.js';
import { recordAdminAudit } from '../models/AdminAuditLog.js';
import { AppError } from '../utils/helpers.js';

const MINOR_EDUCATION_LEVELS = new Set(['9th', '10th', '11th', '12th']);
const MINOR_AGE_RANGES = new Set(['under-13', '13-15', '16-18']);
const VALID_BATCH_MODES = new Set(['online', 'offline', 'hybrid']);
const VALID_REPORT_CATEGORIES = new Set([
  'harassment',
  'inappropriate_contact',
  'academic_misconduct',
  'safety_concern',
  'policy_violation',
  'other',
]);

export function maskPhone(phone) {
  const digits = String(phone || '').trim();
  if (!digits) return null;
  if (digits.length <= 4) return '****';
  return `${'*'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

export function maskEmail(email) {
  const str = String(email || '').trim();
  if (!str || !str.includes('@')) return null;
  const [local, domain] = str.split('@');
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export function isMinorStudent(profile) {
  if (!profile) return false;
  if (MINOR_AGE_RANGES.has(profile.ageRange)) return true;
  if (MINOR_EDUCATION_LEVELS.has(profile.educationLevel)) return true;
  return false;
}

async function getTeacherProfileOrFail(userId) {
  const tp = await TeacherProfile.findOne({ user: userId });
  if (!tp) throw new AppError('Teacher profile not found', 404);
  return tp;
}

async function findActiveAssignment(teacherUserId, studentId) {
  return TeacherStudentAssignment.findOne({
    teacherUser: teacherUserId,
    student: studentId,
    status: { $in: ['active', 'removal_requested', 'reassignment_requested'] },
  });
}

// ═══ Teacher Class Batches ═══
export const listMyBatches = async (req, res, next) => {
  try {
    const batches = await ClassBatch.find({ teacherUser: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { batches } });
  } catch (error) {
    next(error);
  }
};

export const createBatch = async (req, res, next) => {
  try {
    const { name, subject, targetClassOrExam = '', mode = 'online', scheduleNote = '', maxStudents = 30 } = req.body || {};
    if (!String(name || '').trim() || !String(subject || '').trim()) {
      return next(new AppError('Batch name and subject are required', 400));
    }
    if (!VALID_BATCH_MODES.has(mode)) {
      return next(new AppError('Invalid mode. Must be online, offline, or hybrid', 400));
    }
    const maxNum = Number(maxStudents);
    if (!Number.isFinite(maxNum) || maxNum < 1 || maxNum > 500) {
      return next(new AppError('maxStudents must be between 1 and 500', 400));
    }

    const tp = await getTeacherProfileOrFail(req.user._id);
    const batch = await ClassBatch.create({
      teacherProfile: tp._id,
      teacherUser: req.user._id,
      name: String(name).trim(),
      subject: String(subject).trim(),
      targetClassOrExam: String(targetClassOrExam).trim(),
      mode,
      scheduleNote: String(scheduleNote).trim(),
      maxStudents: maxNum,
    });

    res.status(201).json({ success: true, message: 'Class batch created', data: { batch } });
  } catch (error) {
    next(error);
  }
};

export const updateBatch = async (req, res, next) => {
  try {
    const { batchId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(batchId)) {
      return next(new AppError('Invalid batchId', 400));
    }
    const batch = await ClassBatch.findOne({ _id: batchId, teacherUser: req.user._id });
    if (!batch) {
      return next(new AppError('Class batch not found or not owned by you', 404));
    }

    const { name, subject, targetClassOrExam, mode, scheduleNote, maxStudents, status } = req.body || {};
    if (name !== undefined) batch.name = String(name).trim() || batch.name;
    if (subject !== undefined) batch.subject = String(subject).trim() || batch.subject;
    if (targetClassOrExam !== undefined) batch.targetClassOrExam = String(targetClassOrExam).trim();
    if (mode !== undefined) {
      if (!VALID_BATCH_MODES.has(mode)) return next(new AppError('Invalid batch mode', 400));
      batch.mode = mode;
    }
    if (scheduleNote !== undefined) batch.scheduleNote = String(scheduleNote).trim();
    if (maxStudents !== undefined) {
      const n = Number(maxStudents);
      if (!Number.isFinite(n) || n < 1 || n > 500) return next(new AppError('maxStudents must be between 1 and 500', 400));
      batch.maxStudents = n;
    }
    if (status !== undefined) {
      if (!['active', 'archived'].includes(status)) return next(new AppError('Invalid batch status', 400));
      batch.status = status;
    }

    await batch.save();
    res.status(200).json({ success: true, message: 'Class batch updated', data: { batch } });
  } catch (error) {
    next(error);
  }
};

// ═══ Teacher Assigned Students (Contacts Masked by Default) ═══
export const listAssignedStudents = async (req, res, next) => {
  try {
    const assignments = await TeacherStudentAssignment.find({
      teacherUser: req.user._id,
      status: { $in: ['active', 'removal_requested', 'reassignment_requested'] },
    })
      .populate('student', 'name email phone parent isActive')
      .populate('batch', 'name subject mode')
      .sort({ createdAt: -1 });

    const studentIds = assignments.map((a) => a.student?._id).filter(Boolean);
    const [profiles, permissions, restrictions] = await Promise.all([
      StudentProfile.find({ user: { $in: studentIds } }),
      StudentContactPermission.find({ teacherUser: req.user._id, student: { $in: studentIds } }),
      ClassroomRestriction.find({ restrictedBy: req.user._id, restrictedUser: { $in: studentIds }, isActive: true }),
    ]);

    const profileMap = new Map(profiles.map((p) => [String(p.user), p]));
    const permMap = new Map(permissions.map((p) => [String(p.student), p]));
    const restrictSet = new Set(restrictions.map((r) => String(r.restrictedUser)));

    const students = assignments.map((a) => {
      const stu = a.student;
      const prof = stu ? profileMap.get(String(stu._id)) : null;
      const perm = stu ? permMap.get(String(stu._id)) : null;
      const minor = a.isMinor || isMinorStudent(prof);

      return {
        assignmentId: a._id,
        studentId: stu?._id,
        name: stu?.name || 'Student',
        subject: a.subject,
        status: a.status,
        batch: a.batch || null,
        educationLevel: prof?.educationLevel || 'Not specified',
        isMinor: minor,
        guardianConsentStatus: perm?.guardianConsentStatus || a.guardianConsentStatus || (minor ? 'pending' : 'not_required'),
        maskedPhone: maskPhone(stu?.phone),
        maskedEmail: maskEmail(stu?.email),
        contactsMasked: true,
        isRestrictedInClassroom: stu ? restrictSet.has(String(stu._id)) : false,
        assignedAt: a.createdAt,
      };
    });

    res.status(200).json({ success: true, data: { students } });
  } catch (error) {
    next(error);
  }
};

// ═══ Teacher Single Assigned Student Detail (Masked by Default) ═══
export const getAssignedStudentDetail = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return next(new AppError('Invalid studentId', 400));
    }

    const assignment = await findActiveAssignment(req.user._id, studentId);
    if (!assignment) {
      return next(new AppError('Access denied: student is not assigned to you', 403));
    }

    const [student, profile, roadmap, perm, restriction] = await Promise.all([
      User.findById(studentId).select('name email phone parent isActive'),
      StudentProfile.findOne({ user: studentId }),
      Roadmap.findOne({ student: studentId }).select('title overallProgress stages.stageIndex stages.title stages.progress stages.status'),
      StudentContactPermission.findOne({ teacherUser: req.user._id, student: studentId }),
      ClassroomRestriction.findOne({ restrictedBy: req.user._id, restrictedUser: studentId, isActive: true }),
    ]);

    if (!student) {
      return next(new AppError('Student not found', 404));
    }

    let parentUser = null;
    if (student.parent) {
      parentUser = await User.findById(student.parent).select('name email phone');
    }

    const minor = assignment.isMinor || isMinorStudent(profile);
    const guardianConsentStatus =
      perm?.guardianConsentStatus || assignment.guardianConsentStatus || (minor ? 'pending' : 'not_required');

    res.status(200).json({
      success: true,
      data: {
        assignment,
        student: {
          _id: student._id,
          name: student.name,
          educationLevel: profile?.educationLevel || '',
          stream: profile?.stream || '',
          isMinor: minor,
          guardianConsentStatus,
          maskedPhone: maskPhone(student.phone),
          maskedEmail: maskEmail(student.email),
          parentContact: parentUser
            ? {
                name: parentUser.name,
                maskedPhone: maskPhone(parentUser.phone),
                maskedEmail: maskEmail(parentUser.email),
              }
            : null,
          contactsMasked: true,
          isRestrictedInClassroom: Boolean(restriction),
        },
        roadmapSummary: roadmap || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Teacher Add Classroom Note ═══
export const addClassroomNote = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return next(new AppError('Invalid studentId', 400));
    }
    const note = String(req.body?.note || '').trim();
    if (!note) {
      return next(new AppError('Note text is required', 400));
    }

    const assignment = await findActiveAssignment(req.user._id, studentId);
    if (!assignment) {
      return next(new AppError('Access denied: student is not assigned to you', 403));
    }

    assignment.teacherNotes = assignment.teacherNotes || [];
    assignment.teacherNotes.push({ note, createdAt: new Date() });
    await assignment.save();

    res.status(201).json({ success: true, message: 'Note added', data: { teacherNotes: assignment.teacherNotes } });
  } catch (error) {
    next(error);
  }
};

// ═══ Teacher Reveal Assigned Student / Parent Contact (Audit Logged + Minor Guardian Consent Enforced) ═══
export const revealAssignedStudentContact = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { dataType = 'STUDENT_PHONE', reason = '' } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return next(new AppError('Invalid studentId', 400));
    }
    if (!['STUDENT_PHONE', 'PARENT_CONTACT', 'STUDENT_EMAIL'].includes(dataType)) {
      return next(new AppError('Invalid dataType. Must be STUDENT_PHONE, PARENT_CONTACT, or STUDENT_EMAIL', 400));
    }
    const cleanReason = String(reason || '').trim();
    if (cleanReason.length < 5) {
      return next(new AppError('A valid reason (min 5 characters) is required to reveal contact details', 400));
    }

    const assignment = await findActiveAssignment(req.user._id, studentId);
    if (!assignment) {
      await SensitiveDataAccessLog.create({
        actor: req.user._id,
        actorRole: req.user.role,
        targetStudent: studentId,
        dataType,
        reason: cleanReason,
        outcome: 'DENIED_UNASSIGNED',
        ipAddress: req.ip || '',
        userAgent: req.headers?.['user-agent'] || '',
      }).catch(() => {});
      return next(new AppError('Access denied: student is not assigned to you', 403));
    }

    const [student, profile, perm] = await Promise.all([
      User.findById(studentId).select('name email phone parent'),
      StudentProfile.findOne({ user: studentId }),
      StudentContactPermission.findOne({ teacherUser: req.user._id, student: studentId }),
    ]);

    if (!student) {
      return next(new AppError('Student not found', 404));
    }

    const minor = assignment.isMinor || isMinorStudent(profile);
    const consentStatus = perm?.guardianConsentStatus || assignment.guardianConsentStatus || (minor ? 'pending' : 'not_required');

    // Enforce guardian consent for minor students
    if (minor && consentStatus !== 'approved') {
      await SensitiveDataAccessLog.create({
        actor: req.user._id,
        actorRole: req.user.role,
        targetStudent: studentId,
        dataType,
        reason: cleanReason,
        outcome: 'DENIED_MINOR_NO_CONSENT',
        ipAddress: req.ip || '',
        userAgent: req.headers?.['user-agent'] || '',
      }).catch(() => {});
      return next(new AppError('Guardian consent is required before accessing contact details for minor students', 403));
    }

    // Enforce explicit contact permission flag
    const allowed =
      dataType === 'PARENT_CONTACT'
        ? Boolean(perm?.parentContactRevealAllowed)
        : Boolean(perm?.studentPhoneRevealAllowed);

    if (!allowed) {
      await SensitiveDataAccessLog.create({
        actor: req.user._id,
        actorRole: req.user.role,
        targetStudent: studentId,
        dataType,
        reason: cleanReason,
        outcome: 'DENIED_PERMISSION',
        ipAddress: req.ip || '',
        userAgent: req.headers?.['user-agent'] || '',
      }).catch(() => {});
      return next(new AppError('Contact reveal permission has not been granted by student/guardian', 403));
    }

    let revealedValue = null;
    if (dataType === 'STUDENT_PHONE') {
      revealedValue = student.phone || 'Not provided';
    } else if (dataType === 'STUDENT_EMAIL') {
      revealedValue = student.email || 'Not provided';
    } else if (dataType === 'PARENT_CONTACT') {
      const parentUser = student.parent ? await User.findById(student.parent).select('name phone email') : null;
      revealedValue = parentUser
        ? { name: parentUser.name, phone: parentUser.phone || 'Not provided', email: parentUser.email || 'Not provided' }
        : 'No linked parent/guardian contact found';
    }

    await SensitiveDataAccessLog.create({
      actor: req.user._id,
      actorRole: req.user.role,
      targetStudent: studentId,
      dataType,
      reason: cleanReason,
      outcome: 'GRANTED',
      ipAddress: req.ip || '',
      userAgent: req.headers?.['user-agent'] || '',
    });

    await recordAdminAudit({
      actor: req.user._id,
      actorRole: req.user.role,
      action: 'REVEAL_CONTACT',
      targetType: 'User',
      targetId: student._id,
      metadata: { dataType, reason: cleanReason, isMinor: minor },
      req,
      outcome: 'SUCCESS',
    });

    if (perm) {
      perm.lastRevealedAt = new Date();
      await perm.save();
    }

    res.status(200).json({
      success: true,
      data: {
        dataType,
        revealedValue,
        auditLogged: true,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Teacher Request Class Removal / Reassignment (Non-destructive) ═══
export const requestStudentRemovalOrReassignment = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { requestType = 'removal', reason = '', preferredTeacherId = null } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return next(new AppError('Invalid studentId', 400));
    }
    if (!['removal', 'reassignment'].includes(requestType)) {
      return next(new AppError("requestType must be 'removal' or 'reassignment'", 400));
    }
    const cleanReason = String(reason || '').trim();
    if (cleanReason.length < 5) {
      return next(new AppError('Please provide a valid reason (min 5 characters)', 400));
    }

    const assignment = await findActiveAssignment(req.user._id, studentId);
    if (!assignment) {
      return next(new AppError('Access denied: student is not assigned to you', 403));
    }

    assignment.status = requestType === 'reassignment' ? 'reassignment_requested' : 'removal_requested';
    assignment.removalRequestReason = cleanReason;
    assignment.removalRequestedAt = new Date();
    if (preferredTeacherId && mongoose.Types.ObjectId.isValid(preferredTeacherId)) {
      assignment.reassignmentTargetTeacher = preferredTeacherId;
    }
    await assignment.save();

    res.status(200).json({
      success: true,
      message: `${requestType === 'reassignment' ? 'Reassignment' : 'Class removal'} request submitted for Super Admin review. Student account and academic history remain intact.`,
      data: { assignment },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Teacher Block / Restrict Student from Classroom (Preserves Safety & Admin Communication) ═══
export const restrictStudentFromClassroom = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { reason = '' } = req.body || {};
    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return next(new AppError('Invalid studentId', 400));
    }
    const cleanReason = String(reason || '').trim();
    if (cleanReason.length < 5) {
      return next(new AppError('Reason (min 5 characters) is required to restrict a student from classroom interaction', 400));
    }

    const assignment = await findActiveAssignment(req.user._id, studentId);
    if (!assignment) {
      return next(new AppError('Access denied: student is not assigned to you', 403));
    }

    const restriction = await ClassroomRestriction.findOneAndUpdate(
      { restrictedUser: studentId, restrictedBy: req.user._id, scope: 'teacher_classroom' },
      {
        $set: {
          restrictedUser: studentId,
          restrictedBy: req.user._id,
          restrictedByRole: 'teacher',
          scope: 'teacher_classroom',
          reason: cleanReason,
          isActive: true,
          canReportSafety: true,
          canContactAdmin: true,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Classroom interaction restricted. Student academic history, safety reporting, and admin communication remain accessible.',
      data: { restriction },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Hard Block on Teacher Permanently Deleting Student Accounts or Academic History ═══
export const forbidTeacherDeleteStudent = async (req, res, next) => {
  return next(
    new AppError(
      'Teachers cannot permanently delete student accounts or academic history. Request class removal/reassignment or file a moderation report instead.',
      403
    )
  );
};

// ═══ Parent Guardian Consent Management ═══
export const updateGuardianConsent = async (req, res, next) => {
  try {
    const { childId } = req.params;
    const {
      teacherUserId,
      guardianConsentStatus,
      studentPhoneRevealAllowed = false,
      parentContactRevealAllowed = false,
    } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(childId) || !mongoose.Types.ObjectId.isValid(teacherUserId)) {
      return next(new AppError('Valid childId and teacherUserId are required', 400));
    }
    if (!['approved', 'revoked'].includes(guardianConsentStatus)) {
      return next(new AppError("guardianConsentStatus must be 'approved' or 'revoked'", 400));
    }

    const parent = await User.findById(req.user._id);
    const child = await User.findById(childId);
    const isLinked =
      Boolean(parent?.children?.some((c) => String(c) === String(childId))) ||
      (child?.parent && String(child.parent) === String(req.user._id));

    if (!child || !isLinked) {
      return next(new AppError('Access denied: child is not linked to this parent account', 403));
    }

    const isApproved = guardianConsentStatus === 'approved';
    const perm = await StudentContactPermission.findOneAndUpdate(
      { teacherUser: teacherUserId, student: childId },
      {
        $set: {
          student: childId,
          teacherUser: teacherUserId,
          parentUser: req.user._id,
          isMinor: true,
          guardianConsentStatus,
          guardianConsentedAt: new Date(),
          guardianConsentedBy: req.user._id,
          studentPhoneRevealAllowed: isApproved ? Boolean(studentPhoneRevealAllowed) : false,
          parentContactRevealAllowed: isApproved ? Boolean(parentContactRevealAllowed) : false,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    await TeacherStudentAssignment.updateMany(
      { teacherUser: teacherUserId, student: childId },
      { $set: { isMinor: true, guardianConsentStatus } }
    );

    res.status(200).json({
      success: true,
      message: `Guardian consent ${guardianConsentStatus}`,
      data: { permission: perm },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Safety & Moderation Reporting (Always Accessible — Even When Restricted) ═══
export const submitModerationReport = async (req, res, next) => {
  try {
    const { reportedUserId, assignmentId = null, category, description, evidenceUrls = [] } = req.body || {};
    if (!mongoose.Types.ObjectId.isValid(reportedUserId)) {
      return next(new AppError('Valid reportedUserId is required', 400));
    }
    if (!VALID_REPORT_CATEGORIES.has(category)) {
      return next(new AppError('Invalid moderation category', 400));
    }
    const cleanDesc = String(description || '').trim();
    if (cleanDesc.length < 10) {
      return next(new AppError('Please provide a detailed description (min 10 characters)', 400));
    }

    const targetUser = await User.findById(reportedUserId).select('role');
    if (!targetUser) {
      return next(new AppError('Reported user not found', 404));
    }

    const report = await ModerationCase.create({
      reporter: req.user._id,
      reporterRole: req.user.role,
      reportedUser: reportedUserId,
      reportedRole: targetUser.role,
      assignment: assignmentId && mongoose.Types.ObjectId.isValid(assignmentId) ? assignmentId : null,
      category,
      description: cleanDesc,
      evidenceUrls: Array.isArray(evidenceUrls) ? evidenceUrls.map((u) => String(u).trim()).filter(Boolean) : [],
      status: 'open',
    });

    res.status(201).json({
      success: true,
      message: 'Safety / moderation report submitted to Super Admin.',
      data: { report },
    });
  } catch (error) {
    next(error);
  }
};

export const listMyModerationReports = async (req, res, next) => {
  try {
    const reports = await ModerationCase.find({ reporter: req.user._id })
      .populate('reportedUser', 'name role')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { reports } });
  } catch (error) {
    next(error);
  }
};
