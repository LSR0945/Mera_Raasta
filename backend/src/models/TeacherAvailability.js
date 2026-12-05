import mongoose from 'mongoose';

const availabilitySlotSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      required: true,
    },
    startTime: { type: String, required: true, trim: true }, // e.g. "16:00"
    endTime: { type: String, required: true, trim: true },   // e.g. "17:30"
    mode: { type: String, enum: ['online', 'offline', 'hybrid'], default: 'online' },
    isBooked: { type: Boolean, default: false },
  },
  { _id: true }
);

const teacherAvailabilitySchema = new mongoose.Schema(
  {
    teacherProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TeacherProfile',
      required: true,
      unique: true,
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    timezone: { type: String, default: 'Asia/Kolkata' },
    weeklySlots: { type: [availabilitySlotSchema], default: [] },
    isAcceptingStudents: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const TeacherAvailability =
  mongoose.models.TeacherAvailability ||
  mongoose.model('TeacherAvailability', teacherAvailabilitySchema);
export default TeacherAvailability;
