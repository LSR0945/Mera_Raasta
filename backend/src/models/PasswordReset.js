import mongoose from 'mongoose';
import crypto from 'crypto';

const hashOtp = (otp) => crypto.createHash('sha256').update(String(otp)).digest('hex');

const passwordResetSchema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true },
  otp: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  attempts: { type: Number, default: 0 },
  used: { type: Boolean, default: false },
}, { timestamps: true });

passwordResetSchema.statics.createOTP = async function (email) {
  await this.deleteMany({ email, used: false });
  const otp = crypto.randomInt(100000, 1000000).toString();
  await this.create({ email, otp: hashOtp(otp), expiresAt: new Date(Date.now() + 10 * 60 * 1000) });
  return otp;
};

passwordResetSchema.statics.verifyOTP = async function (email, otp) {
  const record = await this.findOne({ email, used: false, expiresAt: { $gt: new Date() } });
  if (!record) return null;
  if ((record.attempts || 0) >= 5) {
    record.used = true;
    await record.save();
    return null;
  }
  if (record.otp !== hashOtp(otp)) {
    record.attempts = (record.attempts || 0) + 1;
    if (record.attempts >= 5) record.used = true;
    await record.save();
    return null;
  }
  record.used = true;
  await record.save();
  return record;
};

export default mongoose.model('PasswordReset', passwordResetSchema);
