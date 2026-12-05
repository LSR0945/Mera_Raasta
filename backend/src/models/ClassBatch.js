import mongoose from 'mongoose';

const classBatchSchema = new mongoose.Schema(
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
    name: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    targetClassOrExam: { type: String, default: '', trim: true },
    mode: { type: String, enum: ['online', 'offline', 'hybrid'], default: 'online' },
    scheduleNote: { type: String, default: '', trim: true },
    maxStudents: { type: Number, default: 30, min: 1, max: 500 },
    status: { type: String, enum: ['active', 'archived'], default: 'active' },
  },
  { timestamps: true }
);

const ClassBatch = mongoose.models.ClassBatch || mongoose.model('ClassBatch', classBatchSchema);
export default ClassBatch;
