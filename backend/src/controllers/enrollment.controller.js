import mongoose from 'mongoose';
import User from '../models/User.js';
import Roadmap from '../models/Roadmap.js';
import StudentProfile from '../models/StudentProfile.js';
import TeacherProfile from '../models/TeacherProfile.js';
import TeacherAvailability from '../models/TeacherAvailability.js';
import TeacherReview from '../models/TeacherReview.js';
import TeacherDemoBooking from '../models/TeacherDemoBooking.js';
import StudentTeacherEnrollment from '../models/StudentTeacherEnrollment.js';
import TeacherSubjectWaitlist from '../models/TeacherSubjectWaitlist.js';
import TeacherStudentAssignment from '../models/TeacherStudentAssignment.js';
import StudentContactPermission from '../models/StudentContactPermission.js';
import { sanitizePublicTeacherProfile } from './teacher.controller.js';
import { isMinorStudent } from './classroom.controller.js';
import { AppError } from '../utils/helpers.js';

export const ESTIMATE_MATCH_DISCLAIMER =
  'Estimate only — match score does not guarantee teaching outcomes, exam rank, or admission.';

export const ALLOWED_STATUS_TRANSITIONS = {
  teacher: {
    PENDING: new Set(['ACCEPTED', 'REJECTED']),
    ACCEPTED: new Set(['COMPLETED', 'CANCELLED']),
    REJECTED: new Set(),
    CANCELLED: new Set(),
    COMPLETED: new Set(),
  },
  student: {
    PENDING: new Set(['CANCELLED']),
    ACCEPTED: new Set(['CANCELLED']),
    REJECTED: new Set(),
    CANCELLED: new Set(),
    COMPLETED: new Set(),
  },
};

export function assertValidStatusTransition(currentStatus, nextStatus, actorRole) {
  const roleMap = ALLOWED_STATUS_TRANSITIONS[actorRole];
  if (!roleMap) throw new AppError('Unauthorized role for status transition', 403);
  const allowed = roleMap[currentStatus];
  if (!allowed || !allowed.has(nextStatus)) {
    throw new AppError(
      `Invalid status transition from ${currentStatus} to ${nextStatus} for ${actorRole}`,
      400
    );
  }
}

const SCHOOL_LEVELS = new Set(['9th', '10th', '11th', '12th']);
const ADVANCED_MEDICAL_OR_PG_REGEX = /\b(mbbs|md|ms|pg|postgraduate|m\.tech|gate|super\s*specialty|clinical|pharmacology|pathology|surgery)\b/i;
const SCHOOL_OR_ENTRANCE_REGEX = /\b(9|10|11|12|9th|10th|11th|12th|school|neet|jee|cuet|foundation|board|cbse|icse)\b/i;

export function resolveCurrentRoadmapStage(roadmap, requestedStageIndex = null) {
  const stages = Array.isArray(roadmap?.stages) ? roadmap.stages : [];
  if (!stages.length) return { currentStage: null, futureStages: [] };

  const sorted = [...stages].sort((a, b) => (a.stageIndex || 0) - (b.stageIndex || 0));
  let current = null;

  if (requestedStageIndex !== null && requestedStageIndex !== undefined) {
    const idxNum = Number(requestedStageIndex);
    current = sorted.find((s) => s.stageIndex === idxNum) || null;
  }

  if (!current) {
    current =
      sorted.find((s) => s.status === 'in_progress') ||
      sorted.find((s) => s.status === 'pending') ||
      sorted[0];
  }

  const futureStages = sorted.filter((s) => (s.stageIndex || 0) > (current?.stageIndex || 0));
  return { currentStage: current, futureStages };
}

export function isStageClassCompatible(studentEducationLevel, teacherSubjects = [], targetSubjectName = '') {
  if (!SCHOOL_LEVELS.has(studentEducationLevel)) return true;
  if (!Array.isArray(teacherSubjects) || teacherSubjects.length === 0) return true;

  const q = String(targetSubjectName || '').toLowerCase();
  const matchedSub = teacherSubjects.find(
    (s) =>
      String(s.subjectName || '').toLowerCase() === q ||
      q.includes(String(s.subjectName || '').toLowerCase()) ||
      String(s.subjectName || '').toLowerCase().includes(q)
  );
  const subsToCheck = matchedSub ? [matchedSub] : teacherSubjects;

  for (const sub of subsToCheck) {
    const tokens = [
      ...(sub.targetClasses || []),
      ...(sub.targetExams || []),
      sub.subjectName || '',
    ].join(' ');
    if (SCHOOL_OR_ENTRANCE_REGEX.test(tokens)) return true;
    if (ADVANCED_MEDICAL_OR_PG_REGEX.test(tokens)) return false;
  }
  return true;
}

function normalizeLanguageName(codeOrName) {
  const v = String(codeOrName || '').trim().toLowerCase();
  if (v === 'en') return 'english';
  if (v === 'hi') return 'hindi';
  return v;
}

/**
 * Transparent 10-Factor Matching Engine for Verified Teachers against a Current Stage Subject
 */
export function scoreTeacherForStageSubject({
  teacher,
  availability = null,
  stageSubject = {},
  roadmap = null,
  profile = null,
}) {
  const targetSub = String(stageSubject.name || '').trim().toLowerCase();
  const stageTopics = (stageSubject.topics || []).map((t) => String(t).toLowerCase());
  const studentEdu = String(profile?.educationLevel || roadmap?.userProfile?.educationLevel || '').toLowerCase();
  const targetExams = (roadmap?.goalInput?.targetExams || []).map((e) => String(e).toLowerCase());
  const prefMode = String(roadmap?.goalInput?.learningMode || profile?.learningModePreference || '').toLowerCase();
  const prefLang = normalizeLanguageName(roadmap?.goalInput?.preferredLanguage || profile?.preferredLanguage);
  const budgetInr = roadmap?.goalInput?.budgetInr ?? null;
  const studentState = String(roadmap?.goalInput?.state || profile?.location?.state || '').toLowerCase();
  const studentDistrict = String(roadmap?.goalInput?.district || profile?.location?.district || '').toLowerCase();

  const teacherSubs = Array.isArray(teacher.subjects) ? teacher.subjects : [];
  const matchedSub = teacherSubs.find((s) => {
    const sn = String(s.subjectName || '').toLowerCase();
    return sn === targetSub || targetSub.includes(sn) || sn.includes(targetSub);
  });

  if (!matchedSub) {
    return null;
  }

  if (!isStageClassCompatible(studentEdu, teacherSubs, targetSub)) {
    return null;
  }

  const reasons = [];
  const factors = {};

  // 1. Subject Match (max 25)
  const exactSub = String(matchedSub.subjectName || '').toLowerCase() === targetSub;
  factors.subjectMatch = exactSub ? 25 : 20;
  reasons.push(`Teaches ${matchedSub.subjectName} matching stage subject '${stageSubject.name}'`);

  // 2. Syllabus / Topic Overlap (max 12)
  const chapters = (matchedSub.chapters || []).map((c) => String(c).toLowerCase());
  const notes = String(matchedSub.syllabusNotes || '').toLowerCase();
  const topicHits = stageTopics.filter((tp) => chapters.some((c) => c.includes(tp) || tp.includes(c)) || notes.includes(tp));
  factors.syllabusOverlap = stageTopics.length ? Math.min(12, 4 + topicHits.length * 4) : 6;
  if (topicHits.length > 0) reasons.push(`Covers ${topicHits.length} stage syllabus topic(s)`);

  // 3. Class / Education Alignment (max 15)
  const targetClasses = (matchedSub.targetClasses || []).map((c) => String(c).toLowerCase());
  const classHit = studentEdu && targetClasses.some((c) => c.includes(studentEdu) || studentEdu.includes(c));
  factors.classAlignment = classHit ? 15 : targetClasses.length === 0 ? 8 : 6;
  if (classHit) reasons.push(`Aligned with your ${studentEdu} stage`);

  // 4. Exam Alignment (max 10)
  const teacherExams = (matchedSub.targetExams || []).map((e) => String(e).toLowerCase());
  const examHits = targetExams.filter((ex) => teacherExams.some((te) => te.includes(ex) || ex.includes(te)));
  factors.examAlignment = examHits.length > 0 ? 10 : targetExams.length === 0 ? 5 : 2;
  if (examHits.length > 0) reasons.push(`Prepares for target exam (${examHits.join(', ')})`);

  // 5. Teaching Mode Fit (max 8)
  const modes = (teacher.teachingModes || []).map((m) => String(m).toLowerCase());
  const modeMatch = prefMode && (modes.includes(prefMode) || modes.includes('hybrid'));
  factors.modeFit = modeMatch ? 8 : 4;
  if (modeMatch) reasons.push(`Supports ${prefMode} teaching mode`);

  // 6. Language Fit (max 8)
  const tLangs = (teacher.languages || []).map((l) => l.toLowerCase());
  const langMatch = prefLang && tLangs.some((l) => l.includes(prefLang) || prefLang.includes(l));
  factors.languageFit = langMatch ? 8 : tLangs.length === 0 ? 4 : 2;
  if (langMatch) reasons.push(`Teaches in your preferred language`);

  // 7. Budget Fit (max 7 — neutral 4 if student skipped budget)
  const teacherMonthly = teacher.feeStructure?.monthlyInr ?? null;
  if (budgetInr !== null && budgetInr !== undefined && teacherMonthly !== null) {
    const monthlyBudgetCap = Math.round(Number(budgetInr) / 12);
    factors.budgetFit = teacherMonthly <= monthlyBudgetCap ? 7 : teacherMonthly <= monthlyBudgetCap * 1.4 ? 4 : 1;
    if (factors.budgetFit >= 7) reasons.push('Fits within your stated annual budget');
  } else {
    factors.budgetFit = 4;
  }

  // 8. Location Fit (max 5 — full 5 for online)
  if (prefMode === 'online' || modes.includes('online')) {
    factors.locationFit = 5;
  } else {
    const tDist = String(teacher.location?.district || '').toLowerCase();
    const tState = String(teacher.location?.state || '').toLowerCase();
    factors.locationFit =
      studentDistrict && tDist === studentDistrict ? 5 : studentState && tState === studentState ? 4 : 2;
  }

  // 9. Experience & Qualifications (max 5)
  const exp = Number(teacher.yearsOfExperience) || 0;
  factors.experienceScore = exp >= 5 ? 5 : exp >= 2 ? 4 : 2;
  if (exp > 0) reasons.push(`${exp} years teaching experience`);

  // 10. Availability & Verified Rating (max 5)
  const hasSlots = Boolean(availability?.isAcceptingStudents && (availability?.weeklySlots || []).length > 0);
  const ratingBonus = teacher.reviewCount > 0 && teacher.ratingAverage >= 4 ? 2 : 0;
  factors.availabilityAndRating = Math.min(5, (hasSlots ? 3 : 1) + ratingBonus);
  if (hasSlots) reasons.push('Has active weekly availability slots');

  const matchScore = Math.min(
    99,
    Object.values(factors).reduce((sum, val) => sum + val, 0)
  );

  return {
    teacher: sanitizePublicTeacherProfile(teacher, availability),
    matchScore,
    isEstimate: true,
    matchReasons: reasons,
    factorBreakdown: factors,
    disclaimer: ESTIMATE_MATCH_DISCLAIMER,
  };
}

// ═══ GET /api/v1/roadmap/recommended-teachers ═══
export const getStageRecommendedTeachers = async (req, res, next) => {
  try {
    const requestedStageIndex = req.query.stageIndex ? Number(req.query.stageIndex) : null;
    const [roadmap, profile, verifiedTeachers, availabilities, waitlistEntries] = await Promise.all([
      Roadmap.findOne({ student: req.user._id }),
      StudentProfile.findOne({ user: req.user._id }),
      TeacherProfile.find({ isVerified: true, verificationStatus: 'verified', accountStatus: 'active' }),
      TeacherAvailability.find({}),
      TeacherSubjectWaitlist.find({ student: req.user._id, status: 'waiting' }),
    ]);

    if (!roadmap) {
      return next(new AppError('No roadmap found. Create your roadmap first to match stage teachers.', 404));
    }

    const { currentStage, futureStages } = resolveCurrentRoadmapStage(roadmap, requestedStageIndex);
    if (!currentStage) {
      return res.status(200).json({
        success: true,
        data: {
          currentStage: null,
          subjectMatches: [],
          disclaimer: ESTIMATE_MATCH_DISCLAIMER,
        },
      });
    }

    const availMap = new Map(availabilities.map((a) => [String(a.teacherProfile), a]));
    const waitlistedSubjects = new Set(waitlistEntries.map((w) => String(w.subject).toLowerCase()));

    const subjectMatches = (currentStage.subjects || []).map((sub) => {
      const matches = verifiedTeachers
        .map((teacher) =>
          scoreTeacherForStageSubject({
            teacher,
            availability: availMap.get(String(teacher._id)) || null,
            stageSubject: sub,
            roadmap,
            profile,
          })
        )
        .filter(Boolean)
        .sort((a, b) => b.matchScore - a.matchScore);

      const hasTeachers = matches.length > 0;
      return {
        subject: sub.name,
        topics: sub.topics || [],
        teachers: matches,
        shortageMessage: hasTeachers ? null : 'No verified teacher currently available for this subject',
        waitlistAvailable: !hasTeachers,
        alreadyWaitlisted: waitlistedSubjects.has(String(sub.name || '').toLowerCase()),
      };
    });

    res.status(200).json({
      success: true,
      data: {
        currentStage: {
          stageIndex: currentStage.stageIndex,
          title: currentStage.title,
          status: currentStage.status,
        },
        excludedFutureStagesCount: futureStages.length,
        subjectMatches,
        disclaimer: ESTIMATE_MATCH_DISCLAIMER,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Waitlist Endpoints ═══
export const joinSubjectWaitlist = async (req, res, next) => {
  try {
    const { subject, stageIndex = 1, preferredMode = 'any', preferredLanguage = 'en', state = '', district = '', roadmapId = null } = req.body || {};
    const cleanSubject = String(subject || '').trim();
    if (!cleanSubject) {
      return next(new AppError('subject is required to join waitlist', 400));
    }
    if (!['online', 'offline', 'hybrid', 'any'].includes(preferredMode)) {
      return next(new AppError('Invalid preferredMode', 400));
    }

    const existing = await TeacherSubjectWaitlist.findOne({
      student: req.user._id,
      subject: cleanSubject,
      status: 'waiting',
    });
    if (existing) {
      return res.status(200).json({
        success: true,
        message: 'You are already on the waitlist for this subject.',
        data: { waitlistEntry: existing },
      });
    }

    const profile = await StudentProfile.findOne({ user: req.user._id });
    const entry = await TeacherSubjectWaitlist.create({
      student: req.user._id,
      roadmapId: roadmapId && mongoose.Types.ObjectId.isValid(roadmapId) ? roadmapId : null,
      stageIndex: Number(stageIndex) || 1,
      subject: cleanSubject,
      educationLevel: profile?.educationLevel || '',
      preferredMode,
      preferredLanguage,
      state: String(state || profile?.location?.state || '').trim(),
      district: String(district || profile?.location?.district || '').trim(),
      status: 'waiting',
    });

    res.status(201).json({
      success: true,
      message: `Added to waitlist for ${cleanSubject}. You will be notified when a verified teacher is available.`,
      data: { waitlistEntry: entry },
    });
  } catch (error) {
    next(error);
  }
};

export const listMyWaitlist = async (req, res, next) => {
  try {
    const entries = await TeacherSubjectWaitlist.find({ student: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { waitlist: entries } });
  } catch (error) {
    next(error);
  }
};

export const cancelWaitlistEntry = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(new AppError('Invalid waitlist ID', 400));
    const entry = await TeacherSubjectWaitlist.findOne({ _id: id, student: req.user._id });
    if (!entry) return next(new AppError('Waitlist entry not found', 404));
    entry.status = 'cancelled';
    await entry.save();
    res.status(200).json({ success: true, message: 'Waitlist entry cancelled' });
  } catch (error) {
    next(error);
  }
};

// ═══ Student Demo Bookings (Strictly PENDING on creation) ═══
export const createDemoBooking = async (req, res, next) => {
  try {
    const { teacherProfileId, subject, stageIndex = 1, roadmapId = null, preferredSlot = {}, studentNote = '' } = req.body || {};
    if (req.body?.status && req.body.status !== 'PENDING') {
      return next(new AppError('Demo bookings must start in PENDING status awaiting teacher approval', 400));
    }
    if (!mongoose.Types.ObjectId.isValid(teacherProfileId)) {
      return next(new AppError('Valid teacherProfileId is required', 400));
    }
    const cleanSubject = String(subject || '').trim();
    if (!cleanSubject) return next(new AppError('subject is required', 400));

    const teacher = await TeacherProfile.findById(teacherProfileId);
    if (!teacher || !teacher.isVerified || teacher.accountStatus !== 'active') {
      return next(new AppError('Demo bookings are allowed only with verified, active teachers', 400));
    }

    const booking = await TeacherDemoBooking.create({
      student: req.user._id,
      teacherProfile: teacher._id,
      teacherUser: teacher.user,
      roadmapId: roadmapId && mongoose.Types.ObjectId.isValid(roadmapId) ? roadmapId : null,
      stageIndex: Number(stageIndex) || 1,
      subject: cleanSubject,
      preferredSlot: {
        day: String(preferredSlot?.day || '').trim(),
        startTime: String(preferredSlot?.startTime || '').trim(),
        endTime: String(preferredSlot?.endTime || '').trim(),
        mode: ['online', 'offline', 'hybrid'].includes(preferredSlot?.mode) ? preferredSlot.mode : 'online',
      },
      studentNote: String(studentNote || '').trim(),
      status: 'PENDING',
    });

    res.status(201).json({
      success: true,
      message: 'Demo booking request submitted (PENDING teacher approval).',
      data: { demoBooking: booking },
    });
  } catch (error) {
    next(error);
  }
};

export const listMyDemoBookings = async (req, res, next) => {
  try {
    const bookings = await TeacherDemoBooking.find({ student: req.user._id })
      .populate('teacherProfile', 'displayName highestQualification isVerified verificationStatus')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { demoBookings: bookings } });
  } catch (error) {
    next(error);
  }
};

export const cancelMyDemoBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(new AppError('Invalid booking ID', 400));
    const booking = await TeacherDemoBooking.findById(id);
    if (!booking) return next(new AppError('Demo booking not found', 404));
    if (String(booking.student) !== String(req.user._id)) {
      return next(new AppError('Forbidden: you can only cancel your own demo booking', 403));
    }
    assertValidStatusTransition(booking.status, 'CANCELLED', 'student');
    booking.status = 'CANCELLED';
    booking.cancelledAt = new Date();
    await booking.save();
    res.status(200).json({ success: true, message: 'Demo booking cancelled', data: { demoBooking: booking } });
  } catch (error) {
    next(error);
  }
};

// ═══ Student Enrollment Requests (Strictly PENDING on creation — No Auto-Enrollment) ═══
export const requestEnrollment = async (req, res, next) => {
  try {
    const { teacherProfileId, subject, stageIndex = 1, roadmapId = null, mode = 'online', demoBookingId = null, studentNote = '' } = req.body || {};
    if (req.body?.status && req.body.status !== 'PENDING') {
      return next(new AppError('Enrollments cannot be self-approved. Status must start as PENDING.', 400));
    }
    if (!mongoose.Types.ObjectId.isValid(teacherProfileId)) {
      return next(new AppError('Valid teacherProfileId is required', 400));
    }
    const cleanSubject = String(subject || '').trim();
    if (!cleanSubject) return next(new AppError('subject is required', 400));
    if (!['online', 'offline', 'hybrid'].includes(mode)) {
      return next(new AppError('Invalid mode', 400));
    }

    const teacher = await TeacherProfile.findById(teacherProfileId);
    if (!teacher || !teacher.isVerified || teacher.accountStatus !== 'active') {
      return next(new AppError('Enrollments are allowed only with verified, active teachers', 400));
    }

    const duplicate = await StudentTeacherEnrollment.findOne({
      student: req.user._id,
      teacherProfile: teacher._id,
      subject: cleanSubject,
      status: { $in: ['PENDING', 'ACCEPTED'] },
    });
    if (duplicate) {
      return next(new AppError(`An active or pending enrollment already exists for ${cleanSubject} with this teacher`, 400));
    }

    const enrollment = await StudentTeacherEnrollment.create({
      student: req.user._id,
      teacherProfile: teacher._id,
      teacherUser: teacher.user,
      roadmapId: roadmapId && mongoose.Types.ObjectId.isValid(roadmapId) ? roadmapId : null,
      stageIndex: Number(stageIndex) || 1,
      subject: cleanSubject,
      mode,
      demoBooking: demoBookingId && mongoose.Types.ObjectId.isValid(demoBookingId) ? demoBookingId : null,
      studentNote: String(studentNote || '').trim(),
      status: 'PENDING',
    });

    res.status(201).json({
      success: true,
      message: 'Enrollment request sent (PENDING teacher approval).',
      data: { enrollment },
    });
  } catch (error) {
    next(error);
  }
};

export const listMyEnrollments = async (req, res, next) => {
  try {
    const enrollments = await StudentTeacherEnrollment.find({ student: req.user._id })
      .populate('teacherProfile', 'displayName highestQualification isVerified verificationStatus')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { enrollments } });
  } catch (error) {
    next(error);
  }
};

export const cancelMyEnrollment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(new AppError('Invalid enrollment ID', 400));
    const enrollment = await StudentTeacherEnrollment.findById(id);
    if (!enrollment) return next(new AppError('Enrollment not found', 404));
    if (String(enrollment.student) !== String(req.user._id)) {
      return next(new AppError('Forbidden: you can only cancel your own enrollment', 403));
    }
    assertValidStatusTransition(enrollment.status, 'CANCELLED', 'student');
    enrollment.status = 'CANCELLED';
    enrollment.cancelledAt = new Date();
    await enrollment.save();
    res.status(200).json({ success: true, message: 'Enrollment cancelled', data: { enrollment } });
  } catch (error) {
    next(error);
  }
};

// ═══ Teacher Incoming Demo Bookings & Enrollment Approval Controls ═══
export const listTeacherDemoBookings = async (req, res, next) => {
  try {
    const bookings = await TeacherDemoBooking.find({ teacherUser: req.user._id })
      .populate('student', 'name')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { demoBookings: bookings } });
  } catch (error) {
    next(error);
  }
};

export const respondToDemoBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, note = '' } = req.body || {};
    if (!mongoose.Types.ObjectId.isValid(id)) return next(new AppError('Invalid booking ID', 400));

    const booking = await TeacherDemoBooking.findById(id);
    if (!booking) return next(new AppError('Demo booking not found', 404));
    if (String(booking.teacherUser) !== String(req.user._id)) {
      return next(new AppError('Forbidden: you do not own this demo booking', 403));
    }

    assertValidStatusTransition(booking.status, status, 'teacher');
    const cleanNote = String(note || '').trim();
    if (status === 'REJECTED' && !cleanNote) {
      return next(new AppError('A response note is required when rejecting a demo booking', 400));
    }

    booking.status = status;
    if (cleanNote) booking.teacherResponseNote = cleanNote;
    if (['ACCEPTED', 'REJECTED'].includes(status)) booking.respondedAt = new Date();
    if (status === 'COMPLETED') booking.completedAt = new Date();
    if (status === 'CANCELLED') booking.cancelledAt = new Date();
    await booking.save();

    res.status(200).json({ success: true, message: `Demo booking ${status}`, data: { demoBooking: booking } });
  } catch (error) {
    next(error);
  }
};

export const listTeacherEnrollments = async (req, res, next) => {
  try {
    const enrollments = await StudentTeacherEnrollment.find({ teacherUser: req.user._id })
      .populate('student', 'name')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { enrollments } });
  } catch (error) {
    next(error);
  }
};

export const respondToEnrollment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, note = '', batchId = null } = req.body || {};
    if (!mongoose.Types.ObjectId.isValid(id)) return next(new AppError('Invalid enrollment ID', 400));

    const enrollment = await StudentTeacherEnrollment.findById(id);
    if (!enrollment) return next(new AppError('Enrollment request not found', 404));
    if (String(enrollment.teacherUser) !== String(req.user._id)) {
      return next(new AppError('Forbidden: you do not own this enrollment request', 403));
    }

    assertValidStatusTransition(enrollment.status, status, 'teacher');
    const cleanNote = String(note || '').trim();
    if (status === 'REJECTED' && !cleanNote) {
      return next(new AppError('A reason note is required when rejecting an enrollment request', 400));
    }

    enrollment.status = status;
    if (cleanNote) enrollment.teacherResponseNote = cleanNote;
    if (['ACCEPTED', 'REJECTED'].includes(status)) enrollment.respondedAt = new Date();
    if (status === 'COMPLETED') enrollment.completedAt = new Date();
    if (status === 'CANCELLED') enrollment.cancelledAt = new Date();
    if (batchId && mongoose.Types.ObjectId.isValid(batchId)) enrollment.batch = batchId;

    // On teacher APPROVAL (ACCEPTED), create Classroom Assignment + Masked Contact Permission
    if (status === 'ACCEPTED' && !enrollment.assignmentCreated) {
      const [studentUser, studentProfile] = await Promise.all([
        User.findById(enrollment.student).select('parent'),
        StudentProfile.findOne({ user: enrollment.student }),
      ]);
      const minor = isMinorStudent(studentProfile);
      const consentStatus = minor ? 'pending' : 'not_required';

      const assignment = await TeacherStudentAssignment.create({
        teacherProfile: enrollment.teacherProfile,
        teacherUser: enrollment.teacherUser,
        student: enrollment.student,
        batch: enrollment.batch || null,
        subject: enrollment.subject,
        status: 'active',
        assignedBy: req.user._id,
        isMinor: minor,
        guardianConsentStatus: consentStatus,
      });

      await StudentContactPermission.findOneAndUpdate(
        { teacherUser: enrollment.teacherUser, student: enrollment.student },
        {
          $setOnInsert: {
            student: enrollment.student,
            teacherUser: enrollment.teacherUser,
            parentUser: studentUser?.parent || null,
            isMinor: minor,
            guardianConsentStatus: consentStatus,
            studentPhoneRevealAllowed: false,
            parentContactRevealAllowed: false,
          },
        },
        { upsert: true, new: true }
      );

      enrollment.assignmentCreated = assignment._id;
    }

    await enrollment.save();
    res.status(200).json({ success: true, message: `Enrollment ${status}`, data: { enrollment } });
  } catch (error) {
    next(error);
  }
};

// ═══ Verified-Enrollment Student Review ═══
export const submitVerifiedTeacherReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rating, comment = '' } = req.body || {};
    if (!mongoose.Types.ObjectId.isValid(id)) return next(new AppError('Invalid teacher ID', 400));

    const numRating = Number(rating);
    if (!Number.isFinite(numRating) || numRating < 1 || numRating > 5) {
      return next(new AppError('rating must be between 1 and 5', 400));
    }

    const acceptedEnrollment = await StudentTeacherEnrollment.findOne({
      student: req.user._id,
      teacherProfile: id,
      status: { $in: ['ACCEPTED', 'COMPLETED'] },
    });
    if (!acceptedEnrollment) {
      return next(new AppError('Only students with an accepted or completed enrollment can submit a verified review', 403));
    }

    const review = await TeacherReview.findOneAndUpdate(
      { teacherProfile: id, student: req.user._id },
      {
        $set: {
          teacherProfile: id,
          student: req.user._id,
          rating: numRating,
          comment: String(comment || '').trim(),
          isVerifiedEnrollment: true,
          isVisible: true,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    const allReviews = await TeacherReview.find({ teacherProfile: id, isVisible: true });
    const count = allReviews.length;
    const avg = count ? Math.round((allReviews.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10 : 0;
    await TeacherProfile.updateOne({ _id: id }, { $set: { ratingAverage: avg, reviewCount: count } });

    res.status(201).json({ success: true, message: 'Verified review saved', data: { review, ratingAverage: avg, reviewCount: count } });
  } catch (error) {
    next(error);
  }
};
