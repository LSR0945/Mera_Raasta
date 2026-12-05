import mongoose from 'mongoose';

// Private Teacher Verification & Contact Vault — strictly Admin & owning Teacher only.
const teacherVerificationSchema = new mongoose.Schema(
  {
    teacherProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TeacherProfile',
      required: true,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    personalPhone: { type: String, default: '', trim: true },
    personalEmail: { type: String, default: '', trim: true, lowercase: true },
    residentialAddress: { type: String, default: '', trim: true },
    idProofType: {
      type: String,
      enum: ['aadhaar_masked', 'pan', 'passport', 'driving_license', 'other'],
      default: 'aadhaar_masked',
    },
    idProofLast4: { type: String, default: '', trim: true },
    idProofDocumentUrl: { type: String, default: '' },
    degreeCertificateUrls: { type: [String], default: [] },
    experienceCertificateUrls: { type: [String], default: [] },
    submissionStatus: {
      type: String,
      enum: ['draft', 'submitted', 'approved', 'rejected'],
      default: 'draft',
    },
    submittedAt: { type: Date },
    reviewedAt: { type: Date },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewerRemarks: { type: String, default: '' },
  },
  { timestamps: true }
);

const TeacherVerification =
  mongoose.models.TeacherVerification ||
  mongoose.model('TeacherVerification', teacherVerificationSchema);
export default TeacherVerification;
