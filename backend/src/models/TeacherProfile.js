import mongoose from 'mongoose';

const subjectExpertiseSchema = new mongoose.Schema(
  {
    subjectName: { type: String, required: true, trim: true },
    chapters: [{ type: String, trim: true }],
    syllabusNotes: { type: String, default: '' },
    targetClasses: [{ type: String, trim: true }],
    targetExams: [{ type: String, trim: true }],
  },
  { _id: false }
);

const degreeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    institution: { type: String, default: '', trim: true },
    year: { type: Number },
    credentialUrl: { type: String, default: '' },
  },
  { _id: false }
);

const pastInstitutionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, default: '', trim: true },
    fromYear: { type: Number },
    toYear: { type: Number },
  },
  { _id: false }
);

const demoVideoSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    subject: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const teacherProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    displayName: { type: String, required: true, trim: true },
    photoUrl: { type: String, default: '' },
    intro: { type: String, default: '' },
    highestQualification: { type: String, default: '', trim: true },
    degreesAndCertificates: { type: [degreeSchema], default: [] },
    pastInstitutions: { type: [pastInstitutionSchema], default: [] },
    yearsOfExperience: { type: Number, default: 0, min: 0, max: 70 },
    subjects: { type: [subjectExpertiseSchema], default: [] },
    teachingStyle: { type: String, default: '' },
    languages: { type: [String], default: [] },
    teachingModes: {
      type: [String],
      enum: ['online', 'offline', 'hybrid'],
      default: ['online'],
    },
    location: {
      city: { type: String, default: '', trim: true },
      district: { type: String, default: '', trim: true },
      state: { type: String, default: '', trim: true },
    },
    demoVideos: { type: [demoVideoSchema], default: [] },
    feeStructure: {
      currency: { type: String, default: 'INR' },
      perHourInr: { type: Number, default: null, min: 0 },
      monthlyInr: { type: Number, default: null, min: 0 },
      demoClassFeeInr: { type: Number, default: 0, min: 0 },
      isFreeDemo: { type: Boolean, default: true },
    },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },

    // Admin-controlled verification & account status (teachers cannot self-verify)
    verificationStatus: {
      type: String,
      enum: ['unverified', 'pending_review', 'verified', 'rejected', 'suspended'],
      default: 'unverified',
    },
    isVerified: { type: Boolean, default: false },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
    },
    verifiedAt: { type: Date },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verificationRemarks: { type: String, default: '' },
  },
  { timestamps: true }
);

teacherProfileSchema.index({ isVerified: 1, verificationStatus: 1, accountStatus: 1 });
teacherProfileSchema.index({ 'subjects.subjectName': 1 });
teacherProfileSchema.index({ 'location.state': 1, 'location.district': 1 });

const TeacherProfile =
  mongoose.models.TeacherProfile || mongoose.model('TeacherProfile', teacherProfileSchema);
export default TeacherProfile;
