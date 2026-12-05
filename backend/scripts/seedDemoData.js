import { fileURLToPath, pathToFileURL } from 'url';
import mongoose from 'mongoose';
import { config } from '../src/config/env.js';
import User from '../src/models/User.js';
import StudentProfile from '../src/models/StudentProfile.js';
import TeacherProfile from '../src/models/TeacherProfile.js';
import TeacherAvailability from '../src/models/TeacherAvailability.js';
import TeacherVerification from '../src/models/TeacherVerification.js';

export const DEMO_MARKER = '[TEST/DEMO ACCOUNT]';
export const DEMO_DEFAULT_PASSWORD = 'DemoTestPassword@123';

export const DEMO_STUDENTS = [
  {
    name: 'Aarav Verma (Demo Class 9)',
    email: 'demo.student.class9@meraraasta.test',
    profile: {
      educationLevel: '9th',
      ageRange: '13-15',
      board: 'CBSE',
      school: 'Demo Secondary School',
      interests: ['Mathematics', 'Science'],
      skills: [{ name: 'Algebra Basics', level: 'beginner' }],
      studyHoursPerDay: 3,
      preferredLanguage: 'en',
      learningModePreference: 'hybrid',
      location: { city: 'Lucknow', district: 'Lucknow', state: 'Uttar Pradesh', country: 'India' },
      careerGoals: { shortTerm: 'Build strong Class 9 Math & Science concepts', dreamJob: 'Engineer' },
      onboardingCompleted: true,
      completedSteps: ['education', 'interests', 'goals'],
    },
  },
  {
    name: 'Ananya Tiwari (Demo Class 10)',
    email: 'demo.student.class10@meraraasta.test',
    profile: {
      educationLevel: '10th',
      ageRange: '13-15',
      board: 'CBSE',
      school: 'Demo Senior Secondary School',
      interests: ['Mathematics', 'Science', 'Computer Science'],
      skills: [{ name: 'HTML Basics', level: 'beginner' }],
      studyHoursPerDay: 4,
      preferredLanguage: 'en',
      learningModePreference: 'online',
      location: { city: 'Patna', district: 'Patna', state: 'Bihar', country: 'India' },
      careerGoals: { shortTerm: 'Score well in Class 10 Boards & choose PCM', dreamJob: 'Software Engineer' },
      onboardingCompleted: true,
      completedSteps: ['education', 'interests', 'goals'],
    },
  },
  {
    name: 'Kabir Nair (Demo Class 11 PCB)',
    email: 'demo.student.class11@meraraasta.test',
    profile: {
      educationLevel: '11th',
      ageRange: '16-18',
      board: 'CBSE',
      stream: 'PCB',
      tenthMarks: { percentage: 86, year: 2025, board: 'CBSE' },
      interests: ['Physics', 'Chemistry', 'Biology'],
      studyHoursPerDay: 5,
      preferredLanguage: 'en',
      learningModePreference: 'hybrid',
      location: { city: 'Kochi', district: 'Ernakulam', state: 'Kerala', country: 'India' },
      careerGoals: { shortTerm: 'Complete Class 11 PCB NCERT thoroughly', dreamJob: 'Doctor' },
      onboardingCompleted: true,
      completedSteps: ['education', 'interests', 'goals'],
    },
  },
  {
    name: 'Diya Kulkarni (Demo Class 12 PCM)',
    email: 'demo.student.class12@meraraasta.test',
    profile: {
      educationLevel: '12th',
      ageRange: '16-18',
      board: 'CBSE',
      stream: 'PCM',
      tenthMarks: { percentage: 89, year: 2024, board: 'CBSE' },
      interests: ['Physics', 'Chemistry', 'Mathematics'],
      studyHoursPerDay: 6,
      preferredLanguage: 'en',
      learningModePreference: 'online',
      location: { city: 'Pune', district: 'Pune', state: 'Maharashtra', country: 'India' },
      careerGoals: { shortTerm: 'Class 12 Boards + JEE Main Practice', dreamJob: 'Software Engineer' },
      onboardingCompleted: true,
      completedSteps: ['education', 'interests', 'goals'],
    },
  },
];

export const DEMO_TEACHERS = [
  {
    name: 'Dr. Kavita Sharma (Demo Math Teacher)',
    email: 'demo.teacher.math@meraraasta.test',
    profile: {
      displayName: 'Dr. Kavita Sharma [Demo]',
      intro: `${DEMO_MARKER} Verified sample Mathematics mentor for Class 9–12 NCERT, Boards, and JEE Foundation.`,
      highestQualification: 'Ph.D. Mathematics',
      degreesAndCertificates: [{ title: 'Ph.D. Mathematics', institution: 'Delhi University (Demo Seed)', year: 2018 }],
      yearsOfExperience: 8,
      teachingStyle: 'Concept-first problem solving with NCERT Exemplar drills',
      languages: ['English', 'Hindi'],
      teachingModes: ['online', 'hybrid'],
      location: { city: 'Delhi', district: 'New Delhi', state: 'Delhi' },
      feeStructure: { currency: 'INR', perHourInr: 450, monthlyInr: 2200, demoClassFeeInr: 0, isFreeDemo: true },
      subjects: [
        {
          subjectName: 'Mathematics',
          targetClasses: ['9th', '10th', '11th', '12th'],
          targetExams: ['CBSE Board', 'ICSE', 'JEE Main', 'CUET'],
          chapters: [
            'Number Systems & Polynomials',
            'Real Numbers, Polynomials & Quadratic Equations',
            'Introduction to Trigonometry & Heights/Distances',
            'Sets, Relations, Functions & Trigonometric Functions',
            'Continuity, Differentiability & Applications of Derivatives',
            'Integrals, Differential Equations & Area Under Curves',
          ],
          syllabusNotes: 'Covers full Class 9-12 NCERT Maths + Board sample papers.',
        },
      ],
    },
    weeklySlots: [
      { day: 'Monday', startTime: '17:00', endTime: '18:30', mode: 'online' },
      { day: 'Wednesday', startTime: '17:00', endTime: '18:30', mode: 'online' },
      { day: 'Saturday', startTime: '10:00', endTime: '12:00', mode: 'hybrid' },
    ],
  },
  {
    name: 'Prof. Rajesh Nair (Demo Science Teacher)',
    email: 'demo.teacher.science@meraraasta.test',
    profile: {
      displayName: 'Prof. Rajesh Nair [Demo]',
      intro: `${DEMO_MARKER} Verified sample Class 9 & 10 Science educator covering Physics, Chemistry & Biology units.`,
      highestQualification: 'M.Sc. Applied Sciences, B.Ed.',
      yearsOfExperience: 7,
      teachingStyle: 'Visual experiments, ray diagrams, and NCERT activity walkthroughs',
      languages: ['English', 'Hindi'],
      teachingModes: ['online', 'offline', 'hybrid'],
      location: { city: 'Lucknow', district: 'Lucknow', state: 'Uttar Pradesh' },
      feeStructure: { currency: 'INR', perHourInr: 350, monthlyInr: 1800, demoClassFeeInr: 0, isFreeDemo: true },
      subjects: [
        {
          subjectName: 'Science',
          targetClasses: ['9th', '10th'],
          targetExams: ['CBSE Board', 'ICSE', 'NTSE', 'State Board'],
          chapters: [
            'Matter in Our Surroundings, Atoms & Structure of Atom',
            'Motion, Force & Laws of Motion',
            'Chemical Reactions, Acids, Bases & Salts',
            'Life Processes, Control, Coordination & Heredity',
            'Light (Reflection & Refraction) & Human Eye',
            'Electricity, Magnetic Effects & Our Environment',
          ],
          syllabusNotes: 'Complete Class 9 and Class 10 NCERT Science coverage.',
        },
      ],
    },
    weeklySlots: [
      { day: 'Tuesday', startTime: '16:30', endTime: '18:00', mode: 'online' },
      { day: 'Thursday', startTime: '16:30', endTime: '18:00', mode: 'hybrid' },
    ],
  },
  {
    name: 'Er. Vivek Deshmukh (Demo Physics Teacher)',
    email: 'demo.teacher.physics@meraraasta.test',
    profile: {
      displayName: 'Er. Vivek Deshmukh [Demo]',
      intro: `${DEMO_MARKER} Verified sample Physics teacher for Class 11-12 Boards, JEE Main, and NEET-UG.`,
      highestQualification: 'M.Tech Physics & Instrumentation',
      yearsOfExperience: 9,
      teachingStyle: 'Free-body diagrams, derivation clarity, and numericals breakdown',
      languages: ['English', 'Hindi'],
      teachingModes: ['online', 'hybrid'],
      location: { city: 'Pune', district: 'Pune', state: 'Maharashtra' },
      feeStructure: { currency: 'INR', perHourInr: 500, monthlyInr: 2500, demoClassFeeInr: 0, isFreeDemo: true },
      subjects: [
        {
          subjectName: 'Physics',
          targetClasses: ['9th', '10th', '11th', '12th'],
          targetExams: ['CBSE Board', 'JEE Main', 'NEET-UG', 'CUET'],
          chapters: [
            'Units, Measurements & Motion in Straight Line / Plane',
            'Laws of Motion, Work, Energy & Power',
            'System of Particles, Rotational Motion & Gravitation',
            'Electric Charges, Fields, Potential & Capacitance',
            'Current Electricity, Moving Charges & Magnetism',
            'Ray Optics, Wave Optics & Dual Nature of Radiation',
          ],
          syllabusNotes: 'Class 11-12 Mechanics, Electrodynamics, Optics, and Modern Physics.',
        },
      ],
    },
    weeklySlots: [
      { day: 'Monday', startTime: '18:30', endTime: '20:00', mode: 'online' },
      { day: 'Friday', startTime: '18:30', endTime: '20:00', mode: 'online' },
    ],
  },
  {
    name: 'Dr. Meenakshi Iyer (Demo Chemistry Teacher)',
    email: 'demo.teacher.chemistry@meraraasta.test',
    profile: {
      displayName: 'Dr. Meenakshi Iyer [Demo]',
      intro: `${DEMO_MARKER} Verified sample Chemistry mentor for Organic, Inorganic & Physical Chemistry (Class 11-12).`,
      highestQualification: 'Ph.D. Organic Chemistry',
      yearsOfExperience: 6,
      teachingStyle: 'Reaction mechanism trees and NCERT line-by-line revision',
      languages: ['English'],
      teachingModes: ['online'],
      location: { city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu' },
      feeStructure: { currency: 'INR', perHourInr: 450, monthlyInr: 2400, demoClassFeeInr: 0, isFreeDemo: true },
      subjects: [
        {
          subjectName: 'Chemistry',
          targetClasses: ['9th', '10th', '11th', '12th'],
          targetExams: ['CBSE Board', 'NEET-UG', 'JEE Main', 'CUET'],
          chapters: [
            'Mole Concept & Structure of Atom',
            'Classification of Elements & Chemical Bonding',
            'Chemical Thermodynamics & Equilibrium',
            'Redox Reactions & General Organic Chemistry (GOC)',
            'Solutions, Electrochemistry & Chemical Kinetics',
            'Aldehydes, Ketones, Carboxylic Acids & Amines',
          ],
          syllabusNotes: 'Structured Organic, Inorganic, and Physical Chemistry for Class 11-12.',
        },
      ],
    },
    weeklySlots: [
      { day: 'Wednesday', startTime: '18:00', endTime: '19:30', mode: 'online' },
      { day: 'Saturday', startTime: '16:00', endTime: '17:30', mode: 'online' },
    ],
  },
  {
    name: 'Dr. Farhan Siddiqui (Demo Biology Teacher)',
    email: 'demo.teacher.biology@meraraasta.test',
    profile: {
      displayName: 'Dr. Farhan Siddiqui [Demo]',
      intro: `${DEMO_MARKER} Verified sample Biology faculty for Class 11-12 NCERT and NEET-UG preparation.`,
      highestQualification: 'M.Sc. Biotechnology, Ph.D. Life Sciences',
      yearsOfExperience: 7,
      teachingStyle: 'Diagram retention maps and high-yield NCERT MCQ practice',
      languages: ['English', 'Hindi'],
      teachingModes: ['online', 'hybrid'],
      location: { city: 'Aligarh', district: 'Aligarh', state: 'Uttar Pradesh' },
      feeStructure: { currency: 'INR', perHourInr: 420, monthlyInr: 2100, demoClassFeeInr: 0, isFreeDemo: true },
      subjects: [
        {
          subjectName: 'Biology',
          targetClasses: ['9th', '10th', '11th', '12th'],
          targetExams: ['CBSE Board', 'NEET-UG', 'CUET'],
          chapters: [
            'Biological Classification, Plant & Animal Kingdom',
            'Biomolecules, Cell Cycle & Cell Division',
            'Human Physiology (Breathing, Circulation, Excretion, Neural & Endocrine)',
            'Principles of Inheritance, Variation & Molecular Genetics',
            'Biotechnology: Principles, Processes & Applications',
          ],
          syllabusNotes: 'NCERT line-by-line Biology for Class 11-12 and NEET-UG.',
        },
      ],
    },
    weeklySlots: [
      { day: 'Tuesday', startTime: '18:00', endTime: '19:30', mode: 'online' },
      { day: 'Thursday', startTime: '18:00', endTime: '19:30', mode: 'online' },
    ],
  },
  {
    name: 'Ms. Anjali Bose (Demo English Teacher)',
    email: 'demo.teacher.english@meraraasta.test',
    profile: {
      displayName: 'Ms. Anjali Bose [Demo]',
      intro: `${DEMO_MARKER} Verified sample English educator for Class 9-12 Literature, Grammar & Writing.`,
      highestQualification: 'M.A. English Literature, B.Ed.',
      yearsOfExperience: 5,
      teachingStyle: 'Structured writing formats and comprehension analysis',
      languages: ['English'],
      teachingModes: ['online', 'hybrid'],
      location: { city: 'Kolkata', district: 'Kolkata', state: 'West Bengal' },
      feeStructure: { currency: 'INR', perHourInr: 300, monthlyInr: 1500, demoClassFeeInr: 0, isFreeDemo: true },
      subjects: [
        {
          subjectName: 'English',
          targetClasses: ['9th', '10th', '11th', '12th'],
          targetExams: ['CBSE Board', 'ICSE', 'CUET'],
          chapters: [
            'Unseen Reading Comprehension',
            'Grammar: Determiners, Tenses & Subject-Verb Concord',
            'First Flight & Footprints Without Feet',
            'Flamingo Prose & Poetry',
          ],
          syllabusNotes: 'Class 9-12 English Core grammar, writing tasks, and NCERT literature.',
        },
      ],
    },
    weeklySlots: [
      { day: 'Friday', startTime: '17:00', endTime: '18:00', mode: 'online' },
      { day: 'Sunday', startTime: '11:00', endTime: '12:00', mode: 'online' },
    ],
  },
  {
    name: 'Mr. Siddharth Rao (Demo CS Teacher)',
    email: 'demo.teacher.cs@meraraasta.test',
    profile: {
      displayName: 'Mr. Siddharth Rao [Demo]',
      intro: `${DEMO_MARKER} Verified sample Computer Science mentor for Python, SQL & Class 9-12 coding.`,
      highestQualification: 'B.Tech Computer Science',
      yearsOfExperience: 5,
      teachingStyle: 'Live code dry-runs, SQL queries, and flowchart exercises',
      languages: ['English', 'Hindi'],
      teachingModes: ['online'],
      location: { city: 'Bengaluru', district: 'Bengaluru Urban', state: 'Karnataka' },
      feeStructure: { currency: 'INR', perHourInr: 400, monthlyInr: 2000, demoClassFeeInr: 0, isFreeDemo: true },
      subjects: [
        {
          subjectName: 'Computer Science',
          targetClasses: ['9th', '10th', '11th', '12th'],
          targetExams: ['CBSE Board', 'CUET'],
          chapters: [
            'HTML5 & CSS Web Page Design',
            'Python Fundamentals, Strings, Lists & Tuples',
            'Functions, Exception & File Handling',
            'Relational Databases & SQL Queries',
          ],
          syllabusNotes: 'Class 9-12 CBSE Computer Science, Python, and SQL.',
        },
      ],
    },
    weeklySlots: [
      { day: 'Saturday', startTime: '18:00', endTime: '19:30', mode: 'online' },
    ],
  },
  {
    name: 'CA Neha Kulkarni (Demo Commerce Teacher)',
    email: 'demo.teacher.commerce@meraraasta.test',
    profile: {
      displayName: 'CA Neha Kulkarni [Demo]',
      intro: `${DEMO_MARKER} Verified sample Accountancy, Economics & Business Studies faculty for Class 11-12.`,
      highestQualification: 'Chartered Accountant (ICAI), M.Com',
      yearsOfExperience: 6,
      teachingStyle: 'Working-note clarity for Partnership/Cash Flow and case-study solving',
      languages: ['English', 'Hindi'],
      teachingModes: ['online', 'hybrid'],
      location: { city: 'Nagpur', district: 'Nagpur', state: 'Maharashtra' },
      feeStructure: { currency: 'INR', perHourInr: 450, monthlyInr: 2200, demoClassFeeInr: 0, isFreeDemo: true },
      subjects: [
        {
          subjectName: 'Accountancy',
          targetClasses: ['11th', '12th'],
          targetExams: ['CBSE Board', 'CA Foundation', 'CUET'],
          chapters: [
            'Journal, Ledger & Trial Balance',
            'Partnership Accounting (Admission, Retirement, Dissolution)',
            'Cash Flow Statements',
          ],
          syllabusNotes: 'Class 11-12 NCERT Accountancy and CA Foundation concepts.',
        },
        {
          subjectName: 'Economics',
          targetClasses: ['11th', '12th'],
          targetExams: ['CBSE Board', 'CA Foundation', 'CUET'],
          chapters: [
            'Microeconomics: Consumer Equilibrium & Demand',
            'Macroeconomics: National Income & Money/Banking',
            'Indian Economic Development',
          ],
          syllabusNotes: 'Statistics, Micro & Macro Economics for Class 11-12.',
        },
        {
          subjectName: 'Business Studies',
          targetClasses: ['11th', '12th'],
          targetExams: ['CBSE Board', 'CUET'],
          chapters: [
            'Principles & Functions of Management',
            'Financial Management & Financial Markets',
            'Marketing Management & Consumer Protection',
          ],
          syllabusNotes: 'NCERT case-based Business Studies preparation.',
        },
      ],
    },
    weeklySlots: [
      { day: 'Monday', startTime: '17:00', endTime: '18:30', mode: 'online' },
      { day: 'Thursday', startTime: '17:00', endTime: '18:30', mode: 'online' },
    ],
  },
];

/**
 * Safely & idempotently seeds dev/test demo students (Class 9-12) and verified teachers.
 * Never deletes or overwrites real existing users or profiles.
 */
export async function seedDemoData({
  env = process.env,
  UserModel = User,
  StudentProfileModel = StudentProfile,
  TeacherProfileModel = TeacherProfile,
  TeacherAvailabilityModel = TeacherAvailability,
  TeacherVerificationModel = TeacherVerification,
} = {}) {
  const nodeEnv = String(env.NODE_ENV || 'development').trim().toLowerCase();
  if (nodeEnv === 'production') {
    throw new Error('Refusing to run seedDemoData.js in production environment (NODE_ENV=production).');
  }

  const demoPassword = env.DEMO_SEED_PASSWORD || DEMO_DEFAULT_PASSWORD;
  const summary = {
    studentsCreated: 0,
    studentsExisting: 0,
    teachersCreated: 0,
    teachersExisting: 0,
    profilesCreated: 0,
    skippedRoleConflict: 0,
  };

  for (const stu of DEMO_STUDENTS) {
    const email = stu.email.toLowerCase();
    let user = await UserModel.findOne({ email });
    if (!user) {
      user = await UserModel.create({
        name: stu.name,
        email,
        password: demoPassword,
        role: 'student',
        bio: `${DEMO_MARKER} Class ${stu.profile.educationLevel} dev/test student account.`,
        class: stu.profile.educationLevel,
        subjects: stu.profile.interests || [],
        isEmailVerified: true,
        isActive: true,
      });
      summary.studentsCreated++;
    } else if (user.role !== 'student') {
      summary.skippedRoleConflict++;
      continue;
    } else {
      summary.studentsExisting++;
    }

    const existingProfile = await StudentProfileModel.findOne({ user: user._id });
    if (!existingProfile) {
      await StudentProfileModel.create({
        user: user._id,
        ...stu.profile,
      });
      summary.profilesCreated++;
    }
  }

  for (const t of DEMO_TEACHERS) {
    const email = t.email.toLowerCase();
    let user = await UserModel.findOne({ email });
    if (!user) {
      user = await UserModel.create({
        name: t.name,
        email,
        password: demoPassword,
        role: 'teacher',
        bio: `${DEMO_MARKER} Verified sample subject teacher.`,
        subjects: t.profile.subjects.map((s) => s.subjectName),
        isEmailVerified: true,
        isActive: true,
      });
      summary.teachersCreated++;
    } else if (user.role !== 'teacher') {
      summary.skippedRoleConflict++;
      continue;
    } else {
      summary.teachersExisting++;
    }

    let tProfile = await TeacherProfileModel.findOne({ user: user._id });
    if (!tProfile) {
      tProfile = await TeacherProfileModel.create({
        user: user._id,
        ...t.profile,
        ratingAverage: 0,
        reviewCount: 0,
        verificationStatus: 'verified',
        isVerified: true,
        accountStatus: 'active',
        verifiedAt: new Date(),
        verificationRemarks: '[TEST/DEMO SEED] Verified strictly for dev/test matching workflow.',
      });
      summary.profilesCreated++;
    }

    const existingAvail = await TeacherAvailabilityModel.findOne({ teacherProfile: tProfile._id });
    if (!existingAvail) {
      await TeacherAvailabilityModel.create({
        teacherProfile: tProfile._id,
        user: user._id,
        timezone: 'Asia/Kolkata',
        weeklySlots: t.weeklySlots || [],
        isAcceptingStudents: true,
      });
    }

    const existingVerification = await TeacherVerificationModel.findOne({ teacherProfile: tProfile._id });
    if (!existingVerification) {
      await TeacherVerificationModel.create({
        teacherProfile: tProfile._id,
        user: user._id,
        personalPhone: 'DEMO-REDACTED',
        personalEmail: email,
        idProofType: 'other',
        idProofLast4: '0000',
        submissionStatus: 'approved',
        submittedAt: new Date(),
        reviewedAt: new Date(),
        reviewerRemarks: '[TEST/DEMO SEED] Synthetic verification placeholder for dev/test only.',
      });
    }
  }

  return summary;
}

async function runCli() {
  if (String(process.env.NODE_ENV || '').trim().toLowerCase() === 'production') {
    console.error('Refusing to run seedDemoData.js when NODE_ENV=production.');
    process.exit(1);
  }
  if (!config.mongoUri) {
    console.error('MONGO_URI is required to run seedDemoData.js.');
    process.exit(1);
  }

  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 15000 });
  try {
    const result = await seedDemoData();
    console.log('Dev/Test Demo Seed Complete (Non-destructive):', result);
    console.log('Demo login password (env DEMO_SEED_PASSWORD or default):', process.env.DEMO_SEED_PASSWORD ? '[from env]' : DEMO_DEFAULT_PASSWORD);
  } finally {
    await mongoose.disconnect();
  }
}

const isDirectExecution =
  process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isDirectExecution) {
  runCli()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('seedDemoData failed:', err.message);
      process.exit(1);
    });
}
