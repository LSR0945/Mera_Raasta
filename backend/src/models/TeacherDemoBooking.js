import mongoose from 'mongoose';

export const LIFECYCLE_STATUSES = ['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED', 'COMPLETED'];

const teacherDemoBookingSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    teacherProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherProfile', required: true, index: true },
    teacherUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    roadmapId: { type: mongoose.Schema.Types.ObjectId, ref: 'Roadmap', default: null },
    stageIndex: { type: Number, default: 1, min: 1 },
    subject: { type: String, required: true, trim: true },
    preferredSlot: {
      day: { type: String, default: '' },
      startTime: { type: String, default: '' },
      endTime: { type: String, default: '' },
      mode: { type: String, enum: ['online', 'offline', 'hybrid'], default: 'online' },
    },
    studentNote: { type: String, default: '', trim: true, maxlength: 500 },
    status: { type: String, enum: LIFECYCLE_STATUSES, default: 'PENDING', index: true },
    teacherResponseNote: { type: String, default: '', trim: true },
    respondedAt: { type: Date },
    completedAt: { type: Date },
    cancelledAt: { type: Date },
  },
  { timestamps: true }
);

const TeacherDemoBooking =
  mongoose.models.TeacherDemoBooking ||
  mongoose.model('TeacherDemoBooking', teacherDemoBookingSchema);
export default TeacherDemoBooking;
