import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['student', 'parent', 'mentor', 'teacher', 'admin'], default: 'student' },
  avatar: { type: String },
  phone: { type: String },
  isActive: { type: Boolean, default: true },
  class: { type: String },
  subjects: [String],
  expertise: [String],
  bio: { type: String },
  rating: { type: Number, default: 0 },
  children: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  parent: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  mentor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  permissions: [String],
  // Email verification (OTP) — register ke baad 6-digit OTP email jata hai
  isEmailVerified: { type: Boolean, default: false },
  emailVerificationOtp: { type: String, select: false },
  emailVerificationOtpExpires: { type: Date, select: false },
  emailVerificationAttempts: { type: Number, default: 0 },
  refreshToken: { type: String, select: false },
  passwordResetToken: { type: String, select: false },
  passwordResetExpires: { type: Date, select: false },
  lastLogin: Date,
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Database-level Single Super Admin Invariant: at most one user can hold role === 'admin'
userSchema.index(
  { role: 1 },
  { unique: true, partialFilterExpression: { role: 'admin' }, name: 'unique_single_super_admin' }
);

export default mongoose.model('User', userSchema);
