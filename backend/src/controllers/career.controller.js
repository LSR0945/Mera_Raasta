import mongoose from 'mongoose';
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
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid career ID', 400));
    }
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

const BUDGET_TIERS = new Set(['low', 'medium', 'high', 'very_high']);
const VALID_CATEGORIES = new Map([
  ['general', 'General'],
  ['ews', 'EWS'],
  ['obc', 'OBC'],
  ['obc-ncl', 'OBC-NCL'],
  ['sc', 'SC'],
  ['st', 'ST'],
  ['pwd', 'PwD'],
  ['pwbd', 'PwBD'],
]);

function normalizeBudgetTier(rawBudget) {
  if (rawBudget === undefined || rawBudget === null || rawBudget === '') return null;
  if (typeof rawBudget === 'number' || (typeof rawBudget === 'string' && /^\d+(\.\d+)?$/.test(rawBudget.trim()))) {
    const amount = Number(rawBudget);
    if (!Number.isFinite(amount) || amount < 0) return { error: 'hypotheticalBudget must be a non-negative number or tier (low/medium/high/very_high)' };
    if (amount <= 25000) return { tier: 'low', budgetInr: amount };
    if (amount <= 100000) return { tier: 'medium', budgetInr: amount };
    if (amount <= 300000) return { tier: 'high', budgetInr: amount };
    return { tier: 'very_high', budgetInr: amount };
  }
  if (typeof rawBudget === 'string') {
    const normalized = rawBudget.trim().toLowerCase();
    if (BUDGET_TIERS.has(normalized)) return { tier: normalized, budgetInr: null };
  }
  return { error: 'Invalid hypotheticalBudget. Use low, medium, high, very_high, or a non-negative INR amount.' };
}

export function computeCareerSimulation({ targetCareer, marks, budgetTier, hours, usedDefaultMarks = false, budgetInr = null }) {
  const probabilityScore = Math.min(95, Math.max(20, Math.round(
    (marks >= 85 ? 40 : marks >= 70 ? 30 : marks >= 55 ? 24 : 16) +
    (hours >= 4 ? 30 : hours >= 2 ? 20 : 10) +
    (budgetTier === 'very_high' ? 25 : budgetTier === 'high' ? 24 : budgetTier === 'medium' ? 20 : 15)
  )));

  const recommendations = [];
  if (marks < 75) {
    recommendations.push('Improving qualifying/mock score toward 75%+ strengthens estimated admission competitiveness.');
  }
  if (hours < 3) {
    recommendations.push('Increasing daily focused study to 3+ hours typically improves preparation consistency.');
  }
  if (budgetTier === 'low') {
    recommendations.push('Prioritize government/central universities, state quota seats, and national/state scholarships.');
  } else {
    recommendations.push(`Alternative tracks and scholarship-backed pathways remain viable under ${budgetTier} budget.`);
  }
  if (usedDefaultMarks) {
    recommendations.push('Baseline 70% marks indicator used because academic marks were not provided; enter actual marks for a sharper estimate.');
  }

  return {
    targetCareer: targetCareer || 'Career Exploration',
    probabilityScore,
    isEstimate: true,
    estimatedTimelineMonths: hours >= 4 ? 12 : hours >= 2 ? 18 : 24,
    readinessLevel: probabilityScore >= 75 ? 'High' : probabilityScore >= 50 ? 'Moderate' : 'Needs Preparation',
    inputsUsed: {
      marksPercentage: marks,
      budgetTier,
      budgetInr,
      dailyHours: hours,
      usedDefaultMarks,
    },
    insights: recommendations,
    disclaimer: 'Estimate only — this simulation provides indicative probabilities based on self-reported academic indicators and does not guarantee admission, rank, or employment.',
  };
}

export function evaluateEligibility({ courseName = '', stream = '', marksPercentage, category = 'General' }) {
  const course = String(courseName || '').trim().toLowerCase();
  const streamNorm = String(stream || '').trim().toLowerCase();
  const catKey = String(category || 'General').trim().toLowerCase();
  const canonicalCategory = VALID_CATEGORIES.get(catKey);
  if (!canonicalCategory) {
    return { error: 'Invalid category. Allowed values: General, EWS, OBC, OBC-NCL, SC, ST, PwD, PwBD.' };
  }

  const isReserved = ['obc', 'obc-ncl', 'sc', 'st'].includes(catKey);
  const isPwD = ['pwd', 'pwbd'].includes(catKey);

  let requiredStream = null;
  let minGeneral = 45;
  let minReserved = 40;
  let minPwD = 40;
  let ruleSummary = 'Standard undergraduate admission norms typically require passing 12th board exams.';

  if (/\b(mbbs|bds|bhms|bams|bums|neet|medical)\b/.test(course)) {
    requiredStream = 'PCB';
    minGeneral = 50;
    minReserved = 40;
    minPwD = 45;
    ruleSummary = 'NMC/NEET-UG norms require 12th pass with Physics, Chemistry, Biology/Biotechnology & English (50% PCB for General/EWS, 45% PwBD, 40% SC/ST/OBC).';
  } else if (/\b(b\.?tech|b\.?e\.?|b\.?arch|engineering|jee)\b/.test(course)) {
    requiredStream = 'PCM';
    minGeneral = 45;
    minReserved = 40;
    minPwD = 40;
    ruleSummary = 'AICTE norms typically require 12th pass with Physics, Chemistry & Mathematics (45% General, 40% reserved); IIT/NIT JoSAA counseling additionally checks 75% or top-20 percentile.';
  } else if (/\b(ll\.?b|law|clat)\b/.test(course)) {
    minGeneral = 45;
    minReserved = ['sc', 'st'].includes(catKey) ? 40 : 42;
    minPwD = 42;
    ruleSummary = 'Bar Council of India (BCI) norms typically require 45% for General (42% OBC, 40% SC/ST) in qualifying examination.';
  } else if (/\b(m\.?tech|m\.?sc|mba|mca|pg|postgraduate|gate|cat)\b/.test(course)) {
    minGeneral = 50;
    minReserved = 45;
    minPwD = 45;
    ruleSummary = 'UGC/AICTE postgraduate norms typically require a recognized Bachelor degree with 50% (45% for reserved categories).';
  } else if (/\b(diploma|polytechnic|iti)\b/.test(course)) {
    minGeneral = 35;
    minReserved = 35;
    minPwD = 35;
    ruleSummary = 'State technical boards typically require Class 10th pass (35%+ depending on state/trade).';
  } else if (/\b(bca|b\.?sc\s*(it|cs)|computer)\b/.test(course)) {
    minGeneral = 45;
    minReserved = 40;
    minPwD = 40;
    ruleSummary = 'Most universities require 12th pass with 45% (40% reserved); several institutions require Mathematics or Computer Science in 12th.';
  }

  const minimumRequired = isPwD ? minPwD : isReserved ? minReserved : minGeneral;

  let streamMismatchReason = null;
  if (streamNorm && requiredStream === 'PCB') {
    const hasBio = /\b(pcb|pcmb|bio|biology|science)\b/.test(streamNorm) && !/\bpcm\b/.test(streamNorm);
    if (!hasBio) {
      streamMismatchReason = 'PCB (Physics, Chemistry, Biology) in 12th is mandatory for MBBS/NEET-UG eligibility.';
    }
  } else if (streamNorm && requiredStream === 'PCM') {
    const hasMath = /\b(pcm|pcmb|math|mathematics|science)\b/.test(streamNorm) && !/\bpcb\b/.test(streamNorm);
    if (!hasMath) {
      streamMismatchReason = 'PCM (Physics, Chemistry, Mathematics) in 12th is typically required for B.Tech/B.E. eligibility.';
    }
  }

  if (marksPercentage === null || marksPercentage === undefined) {
    return {
      isEligible: streamMismatchReason ? false : null,
      status: streamMismatchReason ? 'ineligible_stream' : 'insufficient_data',
      studentMarks: null,
      minimumRequired,
      category: canonicalCategory,
      requiredStream,
      missingFields: ['marksPercentage'],
      verdict: streamMismatchReason || 'Academic marks percentage is required to check eligibility',
      criteriaNote: ruleSummary,
      relaxations: canonicalCategory !== 'General' ? `Category threshold applied (${minimumRequired}% for ${canonicalCategory} vs ${minGeneral}% General).` : null,
      isEstimate: true,
      disclaimer: 'Estimate only — official university/exam eligibility criteria may vary by session, state, and institution.',
    };
  }

  const meetsMarks = marksPercentage >= minimumRequired;
  const isEligible = meetsMarks && !streamMismatchReason;

  let verdict = 'Eligible for entrance / application (estimated)';
  if (streamMismatchReason) verdict = streamMismatchReason;
  else if (!meetsMarks) verdict = `Below estimated ${minimumRequired}% threshold for ${canonicalCategory} category`;

  return {
    isEligible,
    status: isEligible ? 'eligible' : 'below_threshold',
    studentMarks: marksPercentage,
    minimumRequired,
    category: canonicalCategory,
    requiredStream,
    missingFields: [],
    verdict,
    criteriaNote: ruleSummary,
    relaxations: canonicalCategory !== 'General' ? `Category threshold applied (${minimumRequired}% for ${canonicalCategory} vs ${minGeneral}% General).` : null,
    isEstimate: true,
    disclaimer: 'Estimate only — official university/exam eligibility criteria may vary by session, state, and institution.',
  };
}

// ═══ simulateCareerPath (System 2 What-If Simulator) ═══
// POST /careers/simulate
export const simulateCareerPath = async (req, res, next) => {
  try {
    const { targetCareerSlug, hypotheticalMarks, hypotheticalBudget, dailyHours, studentId } = req.body;

    if (studentId && String(studentId) !== String(req.user._id)) {
      return next(new AppError('Forbidden: you can only simulate for your own student profile', 403));
    }

    if (targetCareerSlug !== undefined && typeof targetCareerSlug !== 'string') {
      return next(new AppError('targetCareerSlug must be a string', 400));
    }

    let parsedMarks = null;
    if (hypotheticalMarks !== undefined && hypotheticalMarks !== null && hypotheticalMarks !== '') {
      parsedMarks = Number(hypotheticalMarks);
      if (!Number.isFinite(parsedMarks) || parsedMarks < 0 || parsedMarks > 100) {
        return next(new AppError('hypotheticalMarks must be a number between 0 and 100', 400));
      }
    }

    let parsedHours = null;
    if (dailyHours !== undefined && dailyHours !== null && dailyHours !== '') {
      parsedHours = Number(dailyHours);
      if (!Number.isFinite(parsedHours) || parsedHours < 0.5 || parsedHours > 16) {
        return next(new AppError('dailyHours must be a number between 0.5 and 16', 400));
      }
    }

    const budgetInfo = normalizeBudgetTier(hypotheticalBudget);
    if (budgetInfo?.error) {
      return next(new AppError(budgetInfo.error, 400));
    }

    const profile = await StudentProfile.findOne({ user: req.user._id });

    // Find career
    const normalizedSlug = String(targetCareerSlug || '').trim();
    const career = normalizedSlug
      ? await Career.findOne({
          $or: [
            { slug: normalizedSlug },
            { title: new RegExp(`^${escapeRegex(normalizedSlug)}$`, 'i') },
          ],
        })
      : null;

    const profileMarks = profile?.twelfthMarks?.percentage ?? profile?.tenthMarks?.percentage ?? null;
    const usedDefaultMarks = parsedMarks === null && profileMarks === null;
    const marks = parsedMarks ?? profileMarks ?? 70;
    const budgetTier = budgetInfo?.tier || profile?.budget || 'medium';
    const hours = parsedHours ?? profile?.studyHoursPerDay ?? 3;

    const simulation = computeCareerSimulation({
      targetCareer: career ? career.title : (normalizedSlug || profile?.careerGoals?.dreamJob || 'Career Exploration'),
      marks,
      budgetTier,
      budgetInr: budgetInfo?.budgetInr ?? null,
      hours,
      usedDefaultMarks,
    });

    res.status(200).json({
      success: true,
      data: { simulation },
    });
  } catch (error) { next(error); }
};

// ═══ checkEligibility (System 2 Eligibility Checker) ═══
// POST /careers/eligibility-check
export const checkEligibility = async (req, res, next) => {
  try {
    const { careerId, courseName, stream, marksPercentage, category, studentId } = req.body;

    if (studentId && String(studentId) !== String(req.user._id)) {
      return next(new AppError('Forbidden: you can only check eligibility for your own profile', 403));
    }

    if (careerId !== undefined && careerId !== null && careerId !== '' && !mongoose.Types.ObjectId.isValid(careerId)) {
      return next(new AppError('Invalid careerId', 400));
    }

    if (courseName !== undefined && typeof courseName !== 'string') {
      return next(new AppError('courseName must be a string', 400));
    }

    let marks = null;
    if (marksPercentage !== undefined && marksPercentage !== null && marksPercentage !== '') {
      marks = Number(marksPercentage);
      if (!Number.isFinite(marks) || marks < 0 || marks > 100) {
        return next(new AppError('marksPercentage must be a number between 0 and 100', 400));
      }
    }

    const profile = await StudentProfile.findOne({ user: req.user._id });
    if (marks === null) {
      marks = profile?.twelfthMarks?.percentage ?? profile?.tenthMarks?.percentage ?? null;
    }

    let resolvedCourse = courseName ? courseName.trim() : '';
    if (!resolvedCourse && careerId) {
      const career = await Career.findById(careerId);
      if (!career) return next(new AppError('Career not found', 404));
      resolvedCourse = career.title;
    }

    const eligibility = evaluateEligibility({
      courseName: resolvedCourse,
      stream: stream ?? profile?.twelfthMarks?.stream ?? profile?.stream ?? '',
      marksPercentage: marks,
      category: category || 'General',
    });

    if (eligibility.error) {
      return next(new AppError(eligibility.error, 400));
    }

    res.status(200).json({
      success: true,
      data: { eligibility },
    });
  } catch (error) { next(error); }
};

