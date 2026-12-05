import StudentProfile from '../models/StudentProfile.js';
import { AppError } from '../utils/helpers.js';

const ALLOWED_PROFILE_FIELDS = [
  'educationLevel',
  'ageRange',
  'board',
  'school',
  'college',
  'university',
  'diplomaDetails',
  'degree',
  'semester',
  'graduationStatus',
  'stream',
  'branch',
  'yearOfStudy',
  'tenthMarks',
  'twelfthMarks',
  'academicHistory',
  'subjectMarks',
  'interests',
  'hobbies',
  'preferredCareerFields',
  'skills',
  'budget',
  'budgetAmount',
  'feeAffordability',
  'scholarshipRequired',
  'location',
  'studyHoursPerDay',
  'preferredStudyTime',
  'preferredLanguage',
  'languagesSpoken',
  'learningModePreference',
  'deviceAvailability',
  'internetQuality',
  'preferredLearningStyle',
  'careerGoals',
  'accessibility',
  'completedSteps',
];

export function calculateProfileCompleteness(profile) {
  if (!profile) return 0;
  let score = 0;
  
  // 1. Basic Education & Academic Info (30%)
  if (profile.educationLevel) score += 10;
  if (profile.board || profile.college || profile.school || profile.university) score += 10;
  if ((profile.tenthMarks && profile.tenthMarks.percentage) || 
      (profile.twelfthMarks && profile.twelfthMarks.percentage) ||
      (profile.academicHistory && profile.academicHistory.length > 0)) score += 10;

  // 2. Location & Context (15%)
  if (profile.location && (profile.location.city || profile.location.district || profile.location.state)) score += 15;

  // 3. Interests, Hobbies & Skills (20%)
  if (profile.interests && profile.interests.length > 0) score += 10;
  if (profile.skills && profile.skills.length > 0) score += 10;

  // 4. Study & Learning Preferences (15%)
  if (profile.studyHoursPerDay || profile.learningModePreference) score += 8;
  if (profile.preferredLanguage) score += 7;

  // 5. Goals & Future Vision (20%)
  if (profile.careerGoals && (profile.careerGoals.shortTerm || profile.careerGoals.longTerm || profile.careerGoals.dreamJob)) score += 20;

  return Math.min(100, Math.round(score));
}

function buildProfileUpdates(body, userId, extra = {}) {
  const updates = { user: userId, ...extra };

  for (const field of ALLOWED_PROFILE_FIELDS) {
    if (body[field] !== undefined) {
      updates[field] = body[field];
    }
  }

  if (body.state || body.district || body.city) {
    updates.location = {
      state: body.state || body.location?.state || '',
      district: body.district || body.location?.district || '',
      city: body.city || body.location?.city || '',
      stateCode: body.state || body.location?.stateCode || '',
      country: body.country || body.location?.country || 'India',
      willingToRelocate: Boolean(body.willingToRelocate ?? body.location?.willingToRelocate),
    };
  }

  if (Array.isArray(updates.skills)) {
    updates.skills = updates.skills.map((s) =>
      typeof s === 'string' ? { name: s, level: 'beginner' } : s
    );
  }

  return updates;
}

export const getProfile = async (req, res, next) => {
  try {
    let profile = await StudentProfile.findOne({ user: req.user._id });
    if (profile) {
      const completeness = calculateProfileCompleteness(profile);
      if (profile.profileCompleteness !== completeness) {
        profile.profileCompleteness = completeness;
        await profile.save();
      }
    }
    res.status(200).json({ success: true, data: { profile } });
  } catch (error) { next(error); }
};

export const upsertProfile = async (req, res, next) => {
  try {
    if (
      req.body?.role !== undefined ||
      req.body?.permissions !== undefined ||
      req.body?.isActive !== undefined
    ) {
      return next(new AppError('Role or privilege modification is prohibited', 400));
    }
    const updates = buildProfileUpdates(req.body || {}, req.user._id);
    let profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = new StudentProfile({ ...updates, user: req.user._id });
    } else {
      Object.assign(profile, updates);
    }
    profile.profileCompleteness = calculateProfileCompleteness(profile);
    await profile.save();

    res.status(200).json({ success: true, message: 'Profile updated', data: { profile } });
  } catch (error) { next(error); }
};

export const deleteProfile = async (req, res, next) => {
  try {
    await StudentProfile.deleteOne({ user: req.user._id });
    res.status(200).json({ success: true, message: 'Profile deleted' });
  } catch (error) { next(error); }
};

export const completeOnboarding = async (req, res, next) => {
  try {
    if (
      req.body?.role !== undefined ||
      req.body?.permissions !== undefined ||
      req.body?.isActive !== undefined
    ) {
      return next(new AppError('Role or privilege modification is prohibited', 400));
    }
    const updates = buildProfileUpdates(req.body || {}, req.user._id, { onboardingCompleted: true });
    let profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = new StudentProfile({ ...updates, user: req.user._id });
    } else {
      Object.assign(profile, updates);
    }
    profile.profileCompleteness = calculateProfileCompleteness(profile);
    await profile.save();

    res.status(200).json({ success: true, message: 'Onboarding completed', data: { profile } });
  } catch (error) { next(error); }
};

// Bookmarks Controller Functions
export const getBookmarks = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(200).json({ success: true, data: { bookmarks: [] } });
    }
    const { type } = req.query;
    let bookmarks = profile.bookmarks || [];
    if (type) {
      bookmarks = bookmarks.filter((b) => b.type === type);
    }
    res.status(200).json({ success: true, data: { bookmarks } });
  } catch (error) { next(error); }
};

export const addBookmark = async (req, res, next) => {
  try {
    const { type, refId, title, metadata } = req.body;
    if (!type || !refId || !title) {
      return next(new AppError('type, refId, and title are required for a bookmark', 400));
    }
    let profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = new StudentProfile({ user: req.user._id, bookmarks: [] });
    }
    const exists = profile.bookmarks.some((b) => b.type === type && b.refId === String(refId));
    if (!exists) {
      profile.bookmarks.push({ type, refId: String(refId), title, metadata });
      await profile.save();
    }
    res.status(200).json({ success: true, message: 'Bookmark saved', data: { bookmarks: profile.bookmarks } });
  } catch (error) { next(error); }
};

export const removeBookmark = async (req, res, next) => {
  try {
    const { type, refId } = req.params;
    let profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(200).json({ success: true, message: 'Bookmark removed', data: { bookmarks: [] } });
    }
    profile.bookmarks = profile.bookmarks.filter(
      (b) => !(b.type === type && b.refId === String(refId))
    );
    await profile.save();
    res.status(200).json({ success: true, message: 'Bookmark removed', data: { bookmarks: profile.bookmarks } });
  } catch (error) { next(error); }
};

