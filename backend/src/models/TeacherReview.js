import mongoose from 'mongoose';

const teacherReviewSchema = new mongoose.Schema(
  {
    teacherProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TeacherProfile',
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '', trim: true, maxlength: 1000 },
    isVerifiedEnrollment: { type: Boolean, default: false },
    isVisible: { type: Boolean, default: true },
  },
  { timestamps: true }
);

teacherReviewSchema.index({ teacherProfile: 1, student: 1 }, { unique: true });

const TeacherReview =
  mongoose.models.TeacherReview || mongoose.model('TeacherReview', teacherReviewSchema);
export default TeacherReview;
