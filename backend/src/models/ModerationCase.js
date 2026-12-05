import mongoose from 'mongoose';

const moderationCaseSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reporterRole: {
      type: String,
      enum: ['student', 'parent', 'mentor', 'teacher', 'admin'],
      required: true,
    },
    reportedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reportedRole: { type: String, default: '' },
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherStudentAssignment', default: null },
    category: {
      type: String,
      enum: ['harassment', 'inappropriate_contact', 'academic_misconduct', 'safety_concern', 'policy_violation', 'other'],
      required: true,
    },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    evidenceUrls: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['open', 'under_review', 'resolved', 'dismissed'],
      default: 'open',
      index: true,
    },
    resolutionAction: {
      type: String,
      enum: ['none', 'warning', 'classroom_restriction', 'reassignment', 'account_suspension', 'dismissed'],
      default: 'none',
    },
    resolutionNotes: { type: String, default: '', trim: true },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

const ModerationCase =
  mongoose.models.ModerationCase || mongoose.model('ModerationCase', moderationCaseSchema);
export default ModerationCase;
