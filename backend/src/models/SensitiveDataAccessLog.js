import mongoose from 'mongoose';

const sensitiveDataAccessLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    actorRole: { type: String, required: true, immutable: true },
    targetStudent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    dataType: {
      type: String,
      enum: ['STUDENT_PHONE', 'PARENT_CONTACT', 'STUDENT_EMAIL'],
      required: true,
      immutable: true,
    },
    reason: { type: String, required: true, immutable: true },
    outcome: {
      type: String,
      enum: ['GRANTED', 'DENIED_UNASSIGNED', 'DENIED_MINOR_NO_CONSENT', 'DENIED_PERMISSION'],
      required: true,
      immutable: true,
    },
    ipAddress: { type: String, default: '', immutable: true },
    userAgent: { type: String, default: '', immutable: true },
    timestamp: { type: Date, default: Date.now, immutable: true },
  },
  { timestamps: false }
);

sensitiveDataAccessLogSchema.index({ targetStudent: 1, timestamp: -1 });
sensitiveDataAccessLogSchema.index({ actor: 1, timestamp: -1 });

for (const hook of ['updateOne', 'updateMany', 'findOneAndUpdate', 'deleteOne', 'deleteMany', 'findOneAndDelete']) {
  sensitiveDataAccessLogSchema.pre(hook, function () {
    throw new Error('SensitiveDataAccessLog records are immutable and cannot be modified or deleted.');
  });
}

const SensitiveDataAccessLog =
  mongoose.models.SensitiveDataAccessLog ||
  mongoose.model('SensitiveDataAccessLog', sensitiveDataAccessLogSchema);
export default SensitiveDataAccessLog;
