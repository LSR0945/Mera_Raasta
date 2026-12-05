import mongoose from 'mongoose';

const teacherSubjectWaitlistSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    roadmapId: { type: mongoose.Schema.Types.ObjectId, ref: 'Roadmap', default: null },
    stageIndex: { type: Number, default: 1, min: 1 },
    subject: { type: String, required: true, trim: true, index: true },
    educationLevel: { type: String, default: '' },
    preferredMode: { type: String, enum: ['online', 'offline', 'hybrid', 'any'], default: 'any' },
    preferredLanguage: { type: String, default: 'en' },
    state: { type: String, default: '', trim: true },
    district: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['waiting', 'notified', 'fulfilled', 'cancelled'],
      default: 'waiting',
      index: true,
    },
    notifiedAt: { type: Date },
  },
  { timestamps: true }
);

teacherSubjectWaitlistSchema.index({ student: 1, subject: 1, status: 1 });

const TeacherSubjectWaitlist =
  mongoose.models.TeacherSubjectWaitlist ||
  mongoose.model('TeacherSubjectWaitlist', teacherSubjectWaitlistSchema);
export default TeacherSubjectWaitlist;
