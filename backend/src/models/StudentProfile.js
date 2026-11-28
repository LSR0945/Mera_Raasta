import mongoose from 'mongoose';

const bookmarkSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['career', 'college', 'course', 'scholarship', 'teacher', 'resource'],
    required: true,
  },
  refId: { type: String, required: true },
  title: { type: String, required: true },
  metadata: { type: mongoose.Schema.Types.Mixed },
  savedAt: { type: Date, default: Date.now },
}, { _id: true });

const studentProfileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  // Extended education levels
  educationLevel: {
    type: String,
    enum: [
      '9th', '10th', '11th', '12th',
      'diploma', 'undergraduate', 'postgraduate',
      'job_seeker', 'career_switcher'
    ],
  },
  ageRange: {
    type: String,
    enum: ['under-13', '13-15', '16-18', '19-22', '23-25', '26-30', 'above-30'],
  },
  board: String,
  school: String,
  college: String,
  university: String,
  diplomaDetails: {
    stream: String,
    specialization: String,
    polytechnicName: String,
    yearOfPassing: Number,
  },
  degree: String,
  semester: Number,
  graduationStatus: {
    type: String,
    enum: ['pursuing', 'completed', 'dropped_out', 'on_break'],
    default: 'pursuing',
  },
  stream: String,
  branch: String,
  yearOfStudy: Number,
  tenthMarks: { percentage: Number, year: Number, board: String },
  twelfthMarks: { percentage: Number, year: Number, board: String, stream: String },
  academicHistory: [{
    level: String,
    institution: String,
    scorePercentage: Number,
    year: Number,
    streamOrMajor: String,
  }],
  subjectMarks: [{ subject: String, marks: Number }],
  interests: [String],
  hobbies: [String],
  preferredCareerFields: [String],
  skills: [{ name: String, level: { type: String, enum: ['beginner', 'intermediate', 'advanced'] } }],
  
  // Financial & Affordability
  budget: { type: String, enum: ['low', 'medium', 'high', 'very_high'] },
  budgetAmount: { min: Number, max: Number },
  feeAffordability: {
    maxAnnualTuitionInr: Number,
    willingToTakeEducationLoan: Boolean,
  },
  scholarshipRequired: { type: Boolean, default: false },

  // Location
  location: {
    city: String,
    district: String,
    state: String,
    stateCode: String,
    country: { type: String, default: 'India' },
    willingToRelocate: Boolean,
  },

  // Study & Learning Preferences
  studyHoursPerDay: Number,
  preferredStudyTime: String,
  preferredLanguage: { type: String, default: 'en' },
  languagesSpoken: [String],
  learningModePreference: {
    type: String,
    enum: ['online', 'offline', 'hybrid'],
    default: 'hybrid',
  },
  deviceAvailability: {
    type: String,
    enum: ['smartphone_only', 'laptop_pc', 'tablet', 'shared_device'],
    default: 'smartphone_only',
  },
  internetQuality: {
    type: String,
    enum: ['2g_3g_slow', '4g_mobile', 'broadband_wifi', 'erratic'],
    default: '4g_mobile',
  },
  preferredLearningStyle: {
    type: String,
    enum: ['visual_video', 'reading_theory', 'hands_on_practical', 'mentor_led_interactive'],
  },

  // Career Goals
  careerGoals: {
    shortTerm: String,
    longTerm: String,
    dreamJob: String,
    preferredWorkType: String,
  },

  // Accessibility Requirements (System 8)
  accessibility: {
    highContrastMode: { type: Boolean, default: false },
    screenReaderOptimized: { type: Boolean, default: false },
    fontSizePreference: { type: String, enum: ['normal', 'large', 'x-large'], default: 'normal' },
    reducedMotion: { type: Boolean, default: false },
  },

  // Progress & Profile Completeness
  profileCompleteness: { type: Number, default: 0, min: 0, max: 100 },
  onboardingCompleted: { type: Boolean, default: false },
  completedSteps: [String],

  // Bookmarked Items
  bookmarks: [bookmarkSchema],
}, { timestamps: true });

export default mongoose.model('StudentProfile', studentProfileSchema);

