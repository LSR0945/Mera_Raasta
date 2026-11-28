import Career from '../models/Career.js';
import CareerRecommendation from '../models/CareerRecommendation.js';
import StudentProfile from '../models/StudentProfile.js';
import { AppError, escapeRegex } from '../utils/helpers.js';
import { logActivity } from './activity.controller.js';

function scoreCareerForProfile(career, profile) {
  const interests = (profile.interests || []).map((i) => String(i).toLowerCase());
  const skills = (profile.skills || []).map((s) => String(s.name || s).toLowerCase());
  const dream = String(profile.careerGoals?.dreamJob || '').toLowerCase();
  const haystack = `${career.title} ${career.category || ''} ${career.shortDescription || ''} ${career.description || ''}`.toLowerCase();
  const reqSkills = (career.requiredSkills || []).map((s) => String(s.name || s).toLowerCase());

  let interestMatches = 0;
  for (const intr of interests) {
    if (haystack.includes(intr) || intr.includes(String(career.category || '').toLowerCase())) {
      interestMatches++;
    }
  }

  let skillMatches = 0;
  for (const sk of skills) {
    if (reqSkills.some((r) => r.includes(sk) || sk.includes(r)) || haystack.includes(sk)) {
      skillMatches++;
    }
  }

  const dreamMatch = dream && (career.title.toLowerCase().includes(dream) || dream.includes(career.title.toLowerCase()) || haystack.includes(dream));

  const interestScore = Math.min(95, 55 + interestMatches * 15 + (dreamMatch ? 20 : 0));
  const skillScore = Math.min(95, 45 + skillMatches * 16 + (skills.length ? 8 : 0));
  const academicScore = ['undergraduate', 'postgraduate'].includes(profile.educationLevel) ? 80 : profile.educationLevel === '12th' ? 74 : 68;
  const costText = String(career.educationCost || '').toLowerCase();
  const budgetScore = profile.budget === 'low' && /high|expensive|lakh/i.test(costText) ? 58 : 78;
  const overall = Math.round(interestScore * 0.38 + skillScore * 0.27 + academicScore * 0.2 + budgetScore * 0.15);

  const reasons = [];
  if (dreamMatch) reasons.push(`aligns directly with your goal (${profile.careerGoals.dreamJob})`);
  if (interestMatches > 0) reasons.push(`matches ${interestMatches} of your selected interests`);
  if (skillMatches > 0) reasons.push(`builds on ${skillMatches} of your current skills`);
  if (!reasons.length) reasons.push(`fits your ${profile.educationLevel || 'current'} education profile`);

  return {
    career,
    fitScores: { academic: academicScore, interest: interestScore, skills: skillScore, budget: budgetScore, overall },
    reasoning: `Recommended because it ${reasons.join(' and ')}.`,
  };
}

async function generateProfileRecommendation(userId, profile) {
  const careers = await Career.find({ isActive: true });
  if (!careers.length) return null;

  const ranked = careers
    .map((c) => scoreCareerForProfile(c, profile))
    .sort((a, b) => b.fitScores.overall - a.fitScores.overall);

  const [a, b, c] = ranked;
  return CareerRecommendation.create({
    student: userId,
    planA: a ? { career: a.career._id, fitScores: a.fitScores, reasoning: a.reasoning } : undefined,
    planB: b ? { career: b.career._id, fitScores: b.fitScores, reasoning: b.reasoning } : undefined,
    planC: c ? { career: c.career._id, fitScores: c.fitScores, reasoning: c.reasoning } : undefined,
  });
}

export const getAllCareers = async (req, res, next) => {
  try {
    const { category, search, page = 1, limit = 20 } = req.query;
    const filter = { isActive: true };
    if (category) filter.category = category;
    if (search) {
      const rx = escapeRegex(search);
      filter.$or = [
        { title: { $regex: rx, $options: 'i' } },
        { category: { $regex: rx, $options: 'i' } },
        { shortDescription: { $regex: rx, $options: 'i' } },
      ];
    }
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [careers, total] = await Promise.all([
      Career.find(filter).skip(skip).limit(parseInt(limit)),
      Career.countDocuments(filter),
    ]);
    res.status(200).json({ success: true, data: { careers, pagination: { total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) } } });
  } catch (error) { next(error); }
};

export const getCareerBySlug = async (req, res, next) => {
  try {
    const career = await Career.findOne({ slug: req.params.slug, isActive: true });
    if (!career) return next(new AppError('Career not found', 404));
    if (req.user) logActivity(req.user._id, `Viewed career: ${career.title}`, 'career', { career: career.title, category: career.category });
    res.status(200).json({ success: true, data: { career } });
  } catch (error) { next(error); }
};

export const getCareerById = async (req, res, next) => {
  try {
    const career = await Career.findById(req.params.id);
    if (!career) return next(new AppError('Career not found', 404));
    res.status(200).json({ success: true, data: { career } });
  } catch (error) { next(error); }
};

export const compareCareers = async (req, res, next) => {
  try {
    const { ids } = req.query;
    if (!ids || ids.split(',').length < 2) return next(new AppError('At least 2 career IDs needed', 400));
    const careers = await Career.find({ _id: { $in: ids.split(',') } });
    res.status(200).json({ success: true, data: { careers } });
  } catch (error) { next(error); }
};

export const getRecommendations = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile) return next(new AppError('Please complete your profile first', 400));
    let rec = await CareerRecommendation.findOne({ student: req.user._id });
    if (!rec) rec = await generateProfileRecommendation(req.user._id, profile);
    if (rec) await rec.populate('planA.career planB.career planC.career');
    res.status(200).json({ success: true, data: { recommendation: rec } });
  } catch (error) { next(error); }
};

export const refreshRecommendations = async (req, res, next) => {
  try {
    await CareerRecommendation.deleteMany({ student: req.user._id });
    const profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile) return next(new AppError('Please complete your profile first', 400));
    const rec = await generateProfileRecommendation(req.user._id, profile);
    if (rec) await rec.populate('planA.career planB.career planC.career');
    res.status(200).json({ success: true, data: { recommendation: rec } });
  } catch (error) { next(error); }
};

export const getRecommendationHistory = async (req, res, next) => {
  try {
    const recs = await CareerRecommendation.find({ student: req.user._id }).sort({ createdAt: -1 }).limit(5);
    res.status(200).json({ success: true, data: { recommendations: recs } });
  } catch (error) { next(error); }
};
