import mongoose from 'mongoose';
import { LIFECYCLE_STATUSES } from './TeacherDemoBooking.js';

const studentTeacherEnrollmentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    teacherProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherProfile', required: true, index: true },
    teacherUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    roadmapId: { type: mongoose.Schema.Types.ObjectId, ref: 'Roadmap', default: null },
    stageIndex: { type: Number, default: 1, min: 1 },
    subject: { type: String, required: true, trim: true },
    mode: { type: String, enum: ['online', 'offline', 'hybrid'], default: 'online' },
    demoBooking: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherDemoBooking', default: null },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassBatch', default: null },
    studentNote: { type: String, default: '', trim: true, maxlength: 500 },
    status: { type: String, enum: LIFECYCLE_STATUSES, default: 'PENDING', index: true },
    teacherResponseNote: { type: String, default: '', trim: true },
    respondedAt: { type: Date },
    completedAt: { type: Date },
    cancelledAt: { type: Date },
    assignmentCreated: { type: mongoose.Schema.Types.ObjectId, ref: 'TeacherStudentAssignment', default: null },
  },
  { timestamps: true }
);

studentTeacherEnrollmentSchema.index({ student: 1, teacherProfile: 1, subject: 1 });

const StudentTeacherEnrollment =
  mongoose.models.StudentTeacherEnrollment ||
  mongoose.model('StudentTeacherEnrollment', studentTeacherEnrollmentSchema);
export default StudentTeacherEnrollment;
