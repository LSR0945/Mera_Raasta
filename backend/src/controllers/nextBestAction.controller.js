import NextBestAction from '../models/NextBestAction.js';
import StudentProfile from '../models/StudentProfile.js';
import Roadmap from '../models/Roadmap.js';

// Enhanced Synthesis Engine for Next Best Action (System 2)
export async function buildOrGetNextBestActions(userId, { forceRefresh = false } = {}) {
  let nba = await NextBestAction.findOne({ student: userId });
  const profile = await StudentProfile.findOne({ user: userId });
  const roadmap = await Roadmap.findOne({ student: userId });
  const completeness = profile?.profileCompleteness || 0;
  const currentProgress = roadmap?.overallProgress || 0;

  if (
    !forceRefresh &&
    nba &&
    nba.actions &&
    nba.actions.length > 0 &&
    nba.profileCompleteness === completeness &&
    nba.roadmapProgress === currentProgress
  ) {
    return nba;
  }

  const actions = [];
  if (completeness < 70) {
    actions.push({
      type: 'profile',
      title: 'Complete Key Profile Fields',
      description: 'Add your target exams, study preferences, and skills to boost recommendation accuracy.',
      priority: 'high',
      reason: `Profile completeness is currently ${completeness}%. Reaching 70%+ unlocks optimal matching.`,
      status: 'pending',
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    });
  }

  // Factor 2: Roadmap Status
  if (!roadmap) {
    actions.push({
      type: 'career',
      title: 'Generate Your Personalized Career Roadmap',
      description: 'Use the Roadmap Wizard to construct a structured study plan and timetable.',
      priority: 'high',
      reason: 'No active roadmap detected for your account.',
      status: 'pending',
    });
  } else {
    // Check pending roadmap steps
    const nextPendingNode = (roadmap.nodes || []).find(n => n.status === 'pending' || n.status === 'in_progress');
    if (nextPendingNode) {
      actions.push({
        type: 'lesson',
        title: `Work on: ${nextPendingNode.title}`,
        description: nextPendingNode.description || 'Focus on your next roadmap milestone.',
        priority: 'high',
        reason: 'Current active roadmap milestone.',
        status: 'pending',
      });
    }
  }

  // Factor 3: Assessment & Quiz Check
  actions.push({
    type: 'quiz',
    title: 'Take a Diagnostic Skill Quiz',
    description: 'Assess your subject readiness and pinpoint areas needing focused revision.',
    priority: 'medium',
    reason: 'Periodic diagnostic quizzes sharpen exam accuracy.',
    status: 'pending',
  });

  // Factor 4: Career Exploration
  actions.push({
    type: 'career',
    title: 'Explore Career Paths & What-If Scenarios',
    description: 'Run what-if simulations against different entrance score targets.',
    priority: 'low',
    reason: 'Helps evaluate backup plans and alternative courses.',
    status: 'pending',
  });

  if (!nba) {
    nba = await NextBestAction.create({
      student: userId,
      actions,
      lastAnalyzedAt: new Date(),
      profileCompleteness: completeness,
      roadmapProgress: currentProgress,
    });
  } else {
    const prevStatusMap = new Map((nba.actions || []).map(a => [a.title, a.status]));
    nba.actions = actions.map(a => ({
      ...a,
      status: prevStatusMap.get(a.title) || a.status,
    }));
    nba.lastAnalyzedAt = new Date();
    nba.profileCompleteness = completeness;
    nba.roadmapProgress = currentProgress;
    await nba.save();
  }

  return nba;
}

export const getNextBestActions = async (req, res, next) => {
  try {
    const nba = await buildOrGetNextBestActions(req.user._id);
    res.status(200).json({ success: true, data: { nextBestAction: nba } });
  } catch (error) { next(error); }
};

export const refreshNextBestActions = async (req, res, next) => {
  try {
    const nba = await buildOrGetNextBestActions(req.user._id, { forceRefresh: true });
    res.status(200).json({ success: true, data: { nextBestAction: nba } });
  } catch (error) { next(error); }
};

export const dismissAction = async (req, res, next) => {
  try {
    const idx = Number.parseInt(req.params.actionIndex, 10);
    if (Number.isNaN(idx) || idx < 0 || String(idx) !== String(req.params.actionIndex).trim()) {
      return res.status(400).json({ success: false, message: 'Invalid action index' });
    }
    const nba = await NextBestAction.findOne({ student: req.user._id });
    if (!nba || !nba.actions || !nba.actions[idx]) {
      return res.status(404).json({ success: false, message: 'Action not found' });
    }
    nba.actions[idx].status = 'dismissed';
    await nba.save();
    res.status(200).json({ success: true, message: 'Action dismissed' });
  } catch (error) { next(error); }
};

export const updateActionStatus = async (req, res, next) => {
  try {
    const { actionIndex } = req.params;
    const { status } = req.body;
    const validStatuses = ['pending', 'in_progress', 'completed', 'dismissed'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }
    const idx = Number.parseInt(actionIndex, 10);
    if (Number.isNaN(idx) || idx < 0 || String(idx) !== String(actionIndex).trim()) {
      return res.status(400).json({ success: false, message: 'Invalid action index' });
    }
    const nba = await NextBestAction.findOne({ student: req.user._id });
    if (!nba || !nba.actions || !nba.actions[idx]) {
      return res.status(404).json({ success: false, message: 'Action not found' });
    }
    nba.actions[idx].status = status || 'completed';
    await nba.save();
    res.status(200).json({ success: true, message: 'Action status updated', data: { action: nba.actions[idx] } });
  } catch (error) { next(error); }
};


