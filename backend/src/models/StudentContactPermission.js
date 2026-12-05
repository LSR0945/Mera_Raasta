import mongoose from 'mongoose';

const studentContactPermissionSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    teacherUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    parentUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isMinor: { type: Boolean, default: false },
    guardianConsentStatus: {
      type: String,
      enum: ['not_required', 'pending', 'approved', 'revoked'],
      default: 'not_required',
    },
    guardianConsentedAt: { type: Date },
    guardianConsentedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    studentPhoneRevealAllowed: { type: Boolean, default: false },
    parentContactRevealAllowed: { type: Boolean, default: false },
    lastRevealedAt: { type: Date },
  },
  { timestamps: true }
);

studentContactPermissionSchema.index({ teacherUser: 1, student: 1 }, { unique: true });

const StudentContactPermission =
  mongoose.models.StudentContactPermission ||
  mongoose.model('StudentContactPermission', studentContactPermissionSchema);
export default StudentContactPermission;
