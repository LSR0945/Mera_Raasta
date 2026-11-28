import User from '../models/User.js';
import Roadmap from '../models/Roadmap.js';
import StudentProfile from '../models/StudentProfile.js';
import MentorNote from '../models/MentorNote.js';
import { AppError } from '../utils/helpers.js';

async function assertOwnStudent(mentorId, studentId) {
  const student = await User.findOne({ _id: studentId, mentor: mentorId }).select('-password -refreshToken');
  if (!student) throw new AppError('Student not found', 404);
  return student;
}

export const getStudents = async (req, res, next) => {
  try {
    const rawStudents = await User.find({ mentor: req.user._id }).select('-password -refreshToken');
    const studentIds = rawStudents.map((s) => s._id);
    const [roadmaps, profiles] = await Promise.all([
      Roadmap.find({ student: { $in: studentIds } }).select('student overallProgress title').lean(),
      StudentProfile.find({ user: { $in: studentIds } }).select('user interests educationLevel').lean(),
    ]);

    const roadmapMap = new Map(roadmaps.map((r) => [String(r.student), r]));
    const profileMap = new Map(profiles.map((p) => [String(p.user), p]));

    const students = rawStudents.map((s) => {
      const obj = s.toObject();
      const rm = roadmapMap.get(String(s._id));
      const prof = profileMap.get(String(s._id));
      return {
        ...obj,
        progress: rm?.overallProgress || 0,
        hasRoadmap: Boolean(rm),
        interest: prof?.interests?.[0] || obj.subjects?.[0] || '',
        class: obj.class || prof?.educationLevel || '',
      };
    });

    res.status(200).json({ success: true, data: { students } });
  } catch (error) { next(error); }
};

export const getStats = async (req, res, next) => {
  try {
    const students = await User.find({ mentor: req.user._id });
    let active = 0, completed = 0;
    for (const s of students) {
      const rm = await Roadmap.findOne({ student: s._id });
      if (rm) { if (rm.overallProgress >= 100) completed++; else active++; }
    }
    const reviews = await MentorNote.countDocuments({ mentor: req.user._id });
    res.status(200).json({ success: true, data: { stats: { total: students.length, active, completed, reviews } } });
  } catch (error) { next(error); }
};

export const getStudentDetail = async (req, res, next) => {
  try {
    const student = await assertOwnStudent(req.user._id, req.params.studentId);
    res.status(200).json({ success: true, data: { student } });
  } catch (error) { next(error); }
};

export const getStudentRoadmap = async (req, res, next) => {
  try {
    await assertOwnStudent(req.user._id, req.params.studentId);
    const roadmap = await Roadmap.findOne({ student: req.params.studentId }).sort({ updatedAt: -1 });
    res.status(200).json({ success: true, data: { roadmap } });
  } catch (error) { next(error); }
};

export const getStudentNotes = async (req, res, next) => {
  try {
    await assertOwnStudent(req.user._id, req.params.studentId);
    const notes = await MentorNote.find({ mentor: req.user._id, student: req.params.studentId })
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ success: true, data: { notes } });
  } catch (error) { next(error); }
};

export const addStudentNote = async (req, res, next) => {
  try {
    await assertOwnStudent(req.user._id, req.params.studentId);
    const content = String(req.body.content || '').trim();
    if (!content) return next(new AppError('Note content required', 400));
    const note = await MentorNote.create({
      mentor: req.user._id,
      student: req.params.studentId,
      content: content.slice(0, 2000),
    });
    res.status(201).json({ success: true, message: 'Note added', data: { note } });
  } catch (error) { next(error); }
};

export const getReviews = async (req, res, next) => {
  try {
    const notes = await MentorNote.find({ mentor: req.user._id })
      .populate('student', 'name email')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    const reviews = notes.map((n) => ({
      _id: n._id,
      studentName: n.student?.name || 'Student',
      content: n.content,
      createdAt: n.createdAt,
    }));
    res.status(200).json({ success: true, data: { reviews } });
  } catch (error) { next(error); }
};
