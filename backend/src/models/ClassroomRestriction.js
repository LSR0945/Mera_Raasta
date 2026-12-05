import mongoose from 'mongoose';

const classroomRestrictionSchema = new mongoose.Schema(
  {
    restrictedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    restrictedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    restrictedByRole: {
      type: String,
      enum: ['teacher', 'admin', 'student', 'parent'],
      required: true,
    },
    scope: {
      type: String,
      enum: ['teacher_classroom', 'direct_messages', 'platform_interaction'],
      default: 'teacher_classroom',
    },
    reason: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true, index: true },
    // Safety invariant: restrictions never block safety reporting or Super Admin communication
    canReportSafety: { type: Boolean, default: true, immutable: true },
    canContactAdmin: { type: Boolean, default: true, immutable: true },
    liftedAt: { type: Date },
    liftedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

const ClassroomRestriction =
  mongoose.models.ClassroomRestriction ||
  mongoose.model('ClassroomRestriction', classroomRestrictionSchema);
export default ClassroomRestriction;
