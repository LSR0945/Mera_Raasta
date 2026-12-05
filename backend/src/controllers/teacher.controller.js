import mongoose from 'mongoose';
import TeacherProfile from '../models/TeacherProfile.js';
import TeacherVerification from '../models/TeacherVerification.js';
import TeacherAvailability from '../models/TeacherAvailability.js';
import TeacherReview from '../models/TeacherReview.js';
import { AppError, escapeRegex } from '../utils/helpers.js';

const FORBIDDEN_SELF_FIELDS = [
  'isVerified',
  'verificationStatus',
  'accountStatus',
  'verifiedAt',
  'verifiedBy',
  'verificationRemarks',
  'ratingAverage',
  'reviewCount',
  'role',
  'permissions',
];

const VALID_DAYS = new Set(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);
const VALID_MODES = new Set(['online', 'offline', 'hybrid']);
const VALID_ID_TYPES = new Set(['aadhaar_masked', 'pan', 'passport', 'driving_license', 'other']);
const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function getVerificationBadge(profile) {
  if (profile?.isVerified && profile?.verificationStatus === 'verified') return 'Verified';
  if (profile?.verificationStatus === 'pending_review') return 'Pending Verification';
  if (profile?.verificationStatus === 'rejected') return 'Rejected';
  if (profile?.verificationStatus === 'suspended') return 'Suspended';
  return 'Unverified';
}

export function sanitizePublicTeacherProfile(profileDoc, availabilityDoc = null) {
  if (!profileDoc) return null;
  const p = typeof profileDoc.toObject === 'function' ? profileDoc.toObject() : profileDoc;

  return {
    _id: p._id,
    displayName: p.displayName,
    photoUrl: p.photoUrl || '',
    intro: p.intro || '',
    highestQualification: p.highestQualification || '',
    degreesAndCertificates: (p.degreesAndCertificates || []).map((d) => ({
      title: d.title,
      institution: d.institution || '',
      year: d.year || null,
      credentialUrl: d.credentialUrl || '',
    })),
    pastInstitutions: (p.pastInstitutions || []).map((inst) => ({
      name: inst.name,
      role: inst.role || '',
      fromYear: inst.fromYear || null,
      toYear: inst.toYear || null,
    })),
    yearsOfExperience: p.yearsOfExperience ?? 0,
    subjects: p.subjects || [],
    teachingStyle: p.teachingStyle || '',
    languages: p.languages || [],
    teachingModes: p.teachingModes || [],
    location: {
      city: p.location?.city || '',
      district: p.location?.district || '',
      state: p.location?.state || '',
    },
    demoVideos: p.demoVideos || [],
    feeStructure: {
      currency: p.feeStructure?.currency || 'INR',
      perHourInr: p.feeStructure?.perHourInr ?? null,
      monthlyInr: p.feeStructure?.monthlyInr ?? null,
      demoClassFeeInr: p.feeStructure?.demoClassFeeInr ?? 0,
      isFreeDemo: Boolean(p.feeStructure?.isFreeDemo ?? true),
    },
    ratingAverage: p.ratingAverage ?? 0,
    reviewCount: p.reviewCount ?? 0,
    verificationStatus: p.verificationStatus || 'unverified',
    isVerified: Boolean(p.isVerified),
    verificationBadge: getVerificationBadge(p),
    accountStatus: p.accountStatus || 'active',
    availability: availabilityDoc
      ? {
          timezone: availabilityDoc.timezone || 'Asia/Kolkata',
          isAcceptingStudents: Boolean(availabilityDoc.isAcceptingStudents),
          weeklySlots: availabilityDoc.weeklySlots || [],
        }
      : null,
  };
}

// ═══ Public / Student Discovery: List Teachers ═══
// GET /api/v1/teachers
export const listTeachers = async (req, res, next) => {
  try {
    const {
      subject,
      language,
      mode,
      state,
      district,
      search,
      includeUnverified = 'false',
      page = 1,
      limit = 20,
    } = req.query;

    const showUnverified = String(includeUnverified).toLowerCase() === 'true';
    const filter = { accountStatus: 'active' };

    if (!showUnverified) {
      filter.isVerified = true;
      filter.verificationStatus = 'verified';
    } else {
      filter.verificationStatus = { $ne: 'suspended' };
    }

    if (subject) {
      filter['subjects.subjectName'] = new RegExp(escapeRegex(String(subject).trim()), 'i');
    }
    if (language) {
      filter.languages = new RegExp(`^${escapeRegex(String(language).trim())}$`, 'i');
    }
    if (mode && VALID_MODES.has(String(mode).trim())) {
      filter.teachingModes = String(mode).trim();
    }
    if (state) {
      filter['location.state'] = new RegExp(`^${escapeRegex(String(state).trim())}$`, 'i');
    }
    if (district) {
      filter['location.district'] = new RegExp(`^${escapeRegex(String(district).trim())}$`, 'i');
    }
    if (search) {
      const rx = escapeRegex(String(search).trim());
      filter.$or = [
        { displayName: { $regex: rx, $options: 'i' } },
        { intro: { $regex: rx, $options: 'i' } },
        { highestQualification: { $regex: rx, $options: 'i' } },
        { 'subjects.subjectName': { $regex: rx, $options: 'i' } },
      ];
    }

    const parsedPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const parsedLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 20));
    const skip = (parsedPage - 1) * parsedLimit;

    const [docs, total] = await Promise.all([
      TeacherProfile.find(filter)
        .sort({ isVerified: -1, ratingAverage: -1, yearsOfExperience: -1 })
        .skip(skip)
        .limit(parsedLimit),
      TeacherProfile.countDocuments(filter),
    ]);

    const sanitized = docs.map((d) => sanitizePublicTeacherProfile(d));
    const verifiedTeachers = sanitized.filter((t) => t.isVerified);
    const unverifiedTeachers = sanitized.filter((t) => !t.isVerified);

    res.status(200).json({
      success: true,
      data: {
        teachers: sanitized,
        verifiedTeachers,
        unverifiedTeachers,
        pagination: {
          total,
          page: parsedPage,
          pages: Math.ceil(total / parsedLimit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Public / Student Discovery: Single Teacher Public Profile ═══
// GET /api/v1/teachers/:id
export const getTeacherPublicProfile = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid teacher ID', 400));
    }

    const teacher = await TeacherProfile.findById(id);
    if (!teacher || teacher.accountStatus === 'suspended') {
      return next(new AppError('Teacher profile not found', 404));
    }

    const [availability, reviews] = await Promise.all([
      TeacherAvailability.findOne({ teacherProfile: teacher._id }),
      TeacherReview.find({ teacherProfile: teacher._id, isVisible: true })
        .populate('student', 'name')
        .sort({ createdAt: -1 })
        .limit(20),
    ]);

    res.status(200).json({
      success: true,
      data: {
        teacher: sanitizePublicTeacherProfile(teacher, availability),
        reviews: reviews.map((r) => ({
          _id: r._id,
          studentName: r.student?.name || 'Student',
          rating: r.rating,
          comment: r.comment,
          isVerifiedEnrollment: Boolean(r.isVerifiedEnrollment),
          createdAt: r.createdAt,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Public / Student: Teacher Reviews ═══
// GET /api/v1/teachers/:id/reviews
export const getTeacherReviews = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid teacher ID', 400));
    }

    const reviews = await TeacherReview.find({ teacherProfile: id, isVisible: true })
      .populate('student', 'name')
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      data: {
        reviews: reviews.map((r) => ({
          _id: r._id,
          studentName: r.student?.name || 'Student',
          rating: r.rating,
          comment: r.comment,
          isVerifiedEnrollment: Boolean(r.isVerifiedEnrollment),
          createdAt: r.createdAt,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Teacher Self: Get Own Profile, Verification Status & Availability ═══
// GET /api/v1/teachers/me/profile
export const getMyTeacherProfile = async (req, res, next) => {
  try {
    let profile = await TeacherProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = await TeacherProfile.create({
        user: req.user._id,
        displayName: req.user.name || 'Teacher',
        isVerified: false,
        verificationStatus: 'unverified',
      });
    }

    const [verification, availability] = await Promise.all([
      TeacherVerification.findOne({ teacherProfile: profile._id }),
      TeacherAvailability.findOne({ teacherProfile: profile._id }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        profile,
        verification,
        availability,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ═══ Teacher Self: Update Public Profile, Expertise & Fees ═══
// PUT /api/v1/teachers/me/profile
export const updateMyTeacherProfile = async (req, res, next) => {
  try {
    for (const forbidden of FORBIDDEN_SELF_FIELDS) {
      if (req.body?.[forbidden] !== undefined) {
        return next(
          new AppError(
            `Forbidden field '${forbidden}': verification status, ratings, and roles cannot be modified directly.`,
            400
          )
        );
      }
    }

    const {
      displayName,
      photoUrl,
      intro,
      highestQualification,
      degreesAndCertificates,
      pastInstitutions,
      yearsOfExperience,
      subjects,
      teachingStyle,
      languages,
      teachingModes,
      location,
      demoVideos,
      feeStructure,
    } = req.body || {};

    if (yearsOfExperience !== undefined && yearsOfExperience !== null && yearsOfExperience !== '') {
      const yrs = Number(yearsOfExperience);
      if (!Number.isFinite(yrs) || yrs < 0 || yrs > 70) {
        return next(new AppError('yearsOfExperience must be between 0 and 70', 400));
      }
    }

    if (teachingModes !== undefined) {
      if (!Array.isArray(teachingModes) || teachingModes.some((m) => !VALID_MODES.has(m))) {
        return next(new AppError('teachingModes must only contain online, offline, or hybrid', 400));
      }
    }

    if (feeStructure !== undefined && typeof feeStructure === 'object' && feeStructure !== null) {
      for (const k of ['perHourInr', 'monthlyInr', 'demoClassFeeInr']) {
        if (feeStructure[k] !== undefined && feeStructure[k] !== null && feeStructure[k] !== '') {
          const v = Number(feeStructure[k]);
          if (!Number.isFinite(v) || v < 0) {
            return next(new AppError(`${k} must be a non-negative number`, 400));
          }
        }
      }
    }

    let profile = await TeacherProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = new TeacherProfile({
        user: req.user._id,
        displayName: displayName?.trim() || req.user.name || 'Teacher',
        isVerified: false,
        verificationStatus: 'unverified',
      });
    }

    if (displayName !== undefined) profile.displayName = String(displayName).trim() || profile.displayName;
    if (photoUrl !== undefined) profile.photoUrl = String(photoUrl).trim();
    if (intro !== undefined) profile.intro = String(intro).trim();
    if (highestQualification !== undefined) profile.highestQualification = String(highestQualification).trim();
    if (Array.isArray(degreesAndCertificates)) profile.degreesAndCertificates = degreesAndCertificates;
    if (Array.isArray(pastInstitutions)) profile.pastInstitutions = pastInstitutions;
    if (yearsOfExperience !== undefined && yearsOfExperience !== '') profile.yearsOfExperience = Number(yearsOfExperience);
    if (Array.isArray(subjects)) profile.subjects = subjects;
    if (teachingStyle !== undefined) profile.teachingStyle = String(teachingStyle).trim();
    if (Array.isArray(languages)) profile.languages = languages.map((l) => String(l).trim()).filter(Boolean);
    if (Array.isArray(teachingModes)) profile.teachingModes = teachingModes;
    if (location && typeof location === 'object') {
      profile.location = {
        city: String(location.city ?? profile.location?.city ?? '').trim(),
        district: String(location.district ?? profile.location?.district ?? '').trim(),
        state: String(location.state ?? profile.location?.state ?? '').trim(),
      };
    }
    if (Array.isArray(demoVideos)) profile.demoVideos = demoVideos;
    if (feeStructure && typeof feeStructure === 'object') {
      profile.feeStructure = {
        currency: 'INR',
        perHourInr:
          feeStructure.perHourInr === '' || feeStructure.perHourInr === null
            ? null
            : feeStructure.perHourInr !== undefined
              ? Number(feeStructure.perHourInr)
              : profile.feeStructure?.perHourInr ?? null,
        monthlyInr:
          feeStructure.monthlyInr === '' || feeStructure.monthlyInr === null
            ? null
            : feeStructure.monthlyInr !== undefined
              ? Number(feeStructure.monthlyInr)
              : profile.feeStructure?.monthlyInr ?? null,
        demoClassFeeInr:
          feeStructure.demoClassFeeInr !== undefined && feeStructure.demoClassFeeInr !== ''
            ? Number(feeStructure.demoClassFeeInr)
            : profile.feeStructure?.demoClassFeeInr ?? 0,
        isFreeDemo:
          feeStructure.isFreeDemo !== undefined
            ? Boolean(feeStructure.isFreeDemo)
            : profile.feeStructure?.isFreeDemo ?? true,
      };
    }

    await profile.save();
    res.status(200).json({ success: true, message: 'Teacher profile updated', data: { profile } });
  } catch (error) {
    next(error);
  }
};

// ═══ Teacher Self: Update Weekly Availability ═══
// PUT /api/v1/teachers/me/availability
export const updateMyTeacherAvailability = async (req, res, next) => {
  try {
    const { timezone = 'Asia/Kolkata', weeklySlots = [], isAcceptingStudents = true } = req.body || {};
    if (!Array.isArray(weeklySlots)) {
      return next(new AppError('weeklySlots must be an array', 400));
    }

    for (const slot of weeklySlots) {
      if (!slot || !VALID_DAYS.has(slot.day)) {
        return next(new AppError(`Invalid slot day: ${slot?.day}`, 400));
      }
      if (!TIME_24H_REGEX.test(String(slot.startTime || '')) || !TIME_24H_REGEX.test(String(slot.endTime || ''))) {
        return next(new AppError('Slot startTime and endTime must be valid HH:MM (24h) strings', 400));
      }
      if (slot.mode && !VALID_MODES.has(slot.mode)) {
        return next(new AppError('Slot mode must be online, offline, or hybrid', 400));
      }
    }

    let profile = await TeacherProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = await TeacherProfile.create({
        user: req.user._id,
        displayName: req.user.name || 'Teacher',
      });
    }

    const availability = await TeacherAvailability.findOneAndUpdate(
      { teacherProfile: profile._id },
      {
        $set: {
          teacherProfile: profile._id,
          user: req.user._id,
          timezone: String(timezone || 'Asia/Kolkata').trim(),
          weeklySlots: weeklySlots.map((s) => ({
            day: s.day,
            startTime: s.startTime,
            endTime: s.endTime,
            mode: s.mode || 'online',
            isBooked: Boolean(s.isBooked),
          })),
          isAcceptingStudents: Boolean(isAcceptingStudents),
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    res.status(200).json({ success: true, message: 'Availability updated', data: { availability } });
  } catch (error) {
    next(error);
  }
};

// ═══ Teacher Self: Submit Private Verification Documents ═══
// POST /api/v1/teachers/me/verification
export const submitMyTeacherVerification = async (req, res, next) => {
  try {
    const {
      personalPhone,
      personalEmail,
      residentialAddress,
      idProofType = 'aadhaar_masked',
      idProofLast4,
      idProofDocumentUrl,
      degreeCertificateUrls,
      experienceCertificateUrls,
    } = req.body || {};

    if (!VALID_ID_TYPES.has(idProofType)) {
      return next(new AppError('Invalid idProofType', 400));
    }

    const cleanLast4 = idProofLast4 !== undefined ? String(idProofLast4 || '').trim() : undefined;
    if (cleanLast4 && !/^[A-Za-z0-9]{4}$/.test(cleanLast4)) {
      return next(new AppError('idProofLast4 must be exactly 4 alphanumeric characters', 400));
    }

    if (!String(idProofDocumentUrl || '').trim() && (!Array.isArray(degreeCertificateUrls) || degreeCertificateUrls.length === 0)) {
      return next(new AppError('Provide at least an ID proof document URL or degree certificate URL for verification.', 400));
    }

    let profile = await TeacherProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = await TeacherProfile.create({
        user: req.user._id,
        displayName: req.user.name || 'Teacher',
      });
    }

    const updates = {
      teacherProfile: profile._id,
      user: req.user._id,
      idProofType,
      submissionStatus: 'submitted',
      submittedAt: new Date(),
    };
    if (personalPhone !== undefined) updates.personalPhone = String(personalPhone).trim();
    if (personalEmail !== undefined) updates.personalEmail = String(personalEmail).trim().toLowerCase();
    if (residentialAddress !== undefined) updates.residentialAddress = String(residentialAddress).trim();
    if (cleanLast4 !== undefined) updates.idProofLast4 = cleanLast4;
    if (idProofDocumentUrl !== undefined) updates.idProofDocumentUrl = String(idProofDocumentUrl).trim();
    if (Array.isArray(degreeCertificateUrls)) {
      updates.degreeCertificateUrls = degreeCertificateUrls.map((u) => String(u).trim()).filter(Boolean);
    }
    if (Array.isArray(experienceCertificateUrls)) {
      updates.experienceCertificateUrls = experienceCertificateUrls.map((u) => String(u).trim()).filter(Boolean);
    }

    const verification = await TeacherVerification.findOneAndUpdate(
      { teacherProfile: profile._id },
      { $set: updates },
      { upsert: true, new: true, runValidators: true }
    );

    // Move profile to pending_review, NEVER self-verify
    profile.verificationStatus = 'pending_review';
    profile.isVerified = false;
    await profile.save();

    res.status(200).json({
      success: true,
      message: 'Verification documents submitted for Super Admin review.',
      data: { verification, verificationStatus: profile.verificationStatus },
    });
  } catch (error) {
    next(error);
  }
};
