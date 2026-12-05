import mongoose from 'mongoose';

const teacherNoteSchema = new mongoose.Schema(
  {
    note: { type: String, required: true, trim: true, maxlength: 1000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const teacherStudentAssignmentSchema = new mongoose.Schema(
  {
    teacherProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TeacherProfile',
      required: true,
      index: true,
    },
    teacherUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    batch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClassBatch',
      default: null,
    },
    subject: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['active', 'removal_requested', 'reassignment_requested', 'removed', 'completed'],
      default: 'active',
    },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isMinor: { type: Boolean, default: false },
    guardianConsentStatus: {
      type: String,
      enum: ['not_required', 'pending', 'approved', 'revoked'],
      default: 'not_required',
    },
    removalRequestReason: { type: String, default: '', trim: true },
    removalRequestedAt: { type: Date },
    reassignmentTargetTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TeacherProfile',
      default: null,
    },
    resolvedAt: { type: Date },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolutionNote: { type: String, default: '', trim: true },
    teacherNotes: { type: [teacherNoteSchema], default: [] },
  },
  { timestamps: true }
);

teacherStudentAssignmentSchema.index({ teacherUser: 1, student: 1, subject: 1 });

const TeacherStudentAssignment =
  mongoose.models.TeacherStudentAssignment ||
  mongoose.model('TeacherStudentAssignment', teacherStudentAssignmentSchema);
export default TeacherStudentAssignment;
