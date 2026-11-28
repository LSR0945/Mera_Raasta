import StudentProfile from '../models/StudentProfile.js';

const ALLOWED_PROFILE_FIELDS = [
  'educationLevel',
  'board',
  'college',
  'stream',
  'branch',
  'yearOfStudy',
  'tenthMarks',
  'twelfthMarks',
  'subjectMarks',
  'interests',
  'skills',
  'budget',
  'budgetAmount',
  'location',
  'studyHoursPerDay',
  'preferredStudyTime',
  'preferredLanguage',
  'languagesSpoken',
  'careerGoals',
  'completedSteps',
];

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
      country: 'India',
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
    const profile = await StudentProfile.findOne({ user: req.user._id });
    res.status(200).json({ success: true, data: { profile } });
  } catch (error) { next(error); }
};

export const upsertProfile = async (req, res, next) => {
  try {
    const updates = buildProfileUpdates(req.body || {}, req.user._id);
    const profile = await StudentProfile.findOneAndUpdate(
      { user: req.user._id },
      updates,
      { new: true, upsert: true, runValidators: true }
    );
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
    const updates = buildProfileUpdates(req.body || {}, req.user._id, { onboardingCompleted: true });
    const profile = await StudentProfile.findOneAndUpdate(
      { user: req.user._id },
      updates,
      { new: true, upsert: true, runValidators: true }
    );
    res.status(200).json({ success: true, message: 'Onboarding completed', data: { profile } });
  } catch (error) { next(error); }
};
