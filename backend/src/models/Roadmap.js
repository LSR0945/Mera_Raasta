import mongoose from 'mongoose';

// ═══ Resource Schema ═══
// Har step ke andar kuch resources hote hain (jaise YouTube link, website, book)
// Ye schema un resources ko store karta hai
const ResourceSchema = new mongoose.Schema({
  title: { type: String, required: true },       // Resource ka naam, jaise "freeCodeCamp"
  url: { type: String, default: '' },            // Resource ka link (website URL)
  type: { type: String, enum: ['free', 'paid', 'youtube', 'article', 'book', 'platform'], default: 'free' },
  // Type batata hai ye free hai ya paid hai — user ko dikhane ke liye
}, { _id: false });

// ═══ Node Schema ═══
// Roadmap ka har step ek "node" hai — jaise "Learn Python", "Build Project" etc.
// Har node ke andar uski details hoti hain
const NodeSchema = new mongoose.Schema({
  title: { type: String, required: true },       // Step ka naam, jaise "Learn JavaScript"
  description: { type: String, default: '' },    // Step ki detail — kya karna hai
  type: { type: String, default: 'general' },    // Type — education, project, skill, interview etc.
  category: { type: String, enum: ['learning', 'project', 'practice', 'interview', 'application', 'milestone'], default: 'learning' },
  // Category — ye step kis category ka hai (seekhna, project karna, practice etc.)
  status: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
  // Status — ye step abhi pending hai, chalu hai, ya ho gaya
  progress: { type: Number, default: 0 },        // Kitna progress hua (0 se 100 tak)
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  // Difficulty — ye step kitna mushkil hai
  estimatedDuration: { type: String, default: '' },  // Kitna time lagega, jaise "2 months"
  resources: [ResourceSchema],                    // Is step ke liye useful resources (links)
  tips: { type: String, default: '' },           // Pro tips — kaise karein ye step best tarike se
  whyThis: { type: String, default: '' },        // Kyu zaroori hai ye step — motivation ke liye
  metadata: { type: mongoose.Schema.Types.Mixed, default: null },  // Extra data (kuch bhi ho sakta hai)
  order: { type: Number, default: 0 },           // Step number — pehla, doosra, teesra etc.
}, { _id: true });

// ═══ Milestone Schema ═══
// Milestone = checkpoints — jaise 25% complete, 50% complete etc.
// Ye user ko celebrate karne ke liye hai
const MilestoneSchema = new mongoose.Schema({
  percent: { type: Number, required: true },     // Kitne percent pe milestone hai (25, 50, 75, 100)
  reached: { type: Boolean, default: false },    // Kya ye milestone pahunch gaya?
  reachedAt: { type: Date },                     // Kab pahuncha — date time store hota hai
}, { _id: false });

// ═══ Stage Subject Schema ═══
const StageSubjectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  topics: [{ type: String }],
  resources: [ResourceSchema],
  linkedLmsCourseIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'LmsCourse' }],
  linkedQuizIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'LmsQuiz' }],
  recommendedTeacherProfileIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'TeacherProfile' }],
}, { _id: false });

// ═══ Roadmap Stage Schema (Layer 2 - Computed View Layer) ═══
const StageSchema = new mongoose.Schema({
  stageIndex: { type: Number, required: true },
  title: { type: String, required: true },
  nodeOrderRange: {
    from: { type: Number, default: 0 },
    to: { type: Number, default: 0 },
  },
  estimatedDurationMonths: { type: Number, default: 6 },
  status: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
  progress: { type: Number, default: 0, min: 0, max: 100 },
  subjects: [StageSubjectSchema],
  learningObjectives: [{ type: String }],
  requiredSkills: [{ type: String }],
}, { _id: false });

// ═══ Study Timetable Slot Schema ═══
const TimetableSlotSchema = new mongoose.Schema({
  timeLabel: { type: String, required: true }, // e.g. "06:00 - 07:30 PM"
  subject: { type: String, required: true },
  activityType: { type: String, enum: ['theory', 'practice', 'revision', 'quiz', 'project'], default: 'theory' },
  durationMin: { type: Number, default: 60 },
}, { _id: false });

const TimetableDaySchema = new mongoose.Schema({
  day: { type: String, enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], required: true },
  slots: [TimetableSlotSchema],
}, { _id: false });

// ═══ Main Roadmap Schema ═══
// Ye poora roadmap ka structure hai — ek student ka ek roadmap hoga
const RoadmapSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  career: { type: mongoose.Schema.Types.ObjectId, ref: 'Career', default: null },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  nodes: { type: [NodeSchema], default: [] },
  milestones: { type: [MilestoneSchema], default: [] },
  overallProgress: { type: Number, default: 0 },
  userProfile: {
    educationLevel: String,
    skills: [String],
    interests: [String],
    budget: String,
  },

  // ─── Extended Fields (System 10 & Unified Roadmap Architecture) ───
  goalInput: {
    desiredCareer: String,
    desiredCourse: String,
    educationLevel: String,
    stream: String,
    focusSubjects: [String],
    targetExams: [String],
    district: String,
    state: String,
    willingToRelocate: Boolean,
    budgetInr: Number,
    dailyStudyHours: Number,
    preferredLanguage: String,
    learningMode: String,
    deviceAvailability: String,
  },
  planAlternatives: {
    planA: {
      title: String,
      summary: String,
      whyRecommended: String,
      eligibilityStatus: String,
      estimatedCostInr: { type: Number, default: null },
      timelineMonths: Number,
    },
    planB: {
      title: String,
      summary: String,
      whyRecommended: String,
      eligibilityStatus: String,
      estimatedCostInr: { type: Number, default: null },
      timelineMonths: Number,
    },
    planC: {
      title: String,
      summary: String,
      whyRecommended: String,
      eligibilityStatus: String,
      estimatedCostInr: { type: Number, default: null },
      timelineMonths: Number,
    },
  },
  stages: { type: [StageSchema], default: [] }, // Computed view synchronized with nodes[]
  studyTimetable: { type: [TimetableDaySchema], default: [] },

  isEstimateDisclaimerShown: { type: Boolean, default: true },
  disclaimer: {
    type: String,
    default: 'Estimate only — not a guarantee of admission, rank, or employment.',
  },
  teacherRecsGeneratedAt: Date,
}, { timestamps: true });


export default mongoose.models.Roadmap || mongoose.model('Roadmap', RoadmapSchema);