export const ESTIMATE_DISCLAIMER_TEXT =
  'Estimate only — not a guarantee of admission, rank, or employment.';

export const WIZARD_EDUCATION_LEVELS = [
  { value: '9th', label: 'Class 9' },
  { value: '10th', label: 'Class 10' },
  { value: '11th', label: 'Class 11' },
  { value: '12th', label: 'Class 12' },
  { value: 'diploma', label: 'Diploma / ITI' },
  { value: 'undergraduate', label: 'Undergraduate (UG)' },
  { value: 'postgraduate', label: 'Postgraduate (PG)' },
  { value: 'job_seeker', label: 'Job Seeker' },
  { value: 'career_switcher', label: 'Career Switcher' },
];

export const SCHOOL_EDUCATION_LEVEL_SET = new Set(['9th', '10th', '11th', '12th']);
export const SCHOOL_STREAM_PRESETS = ['PCM', 'PCB', 'PCMB', 'Commerce', 'Arts'];
export const SCHOOL_SUBJECT_CHIPS = {
  junior: ['Mathematics', 'Science', 'Social Science', 'English', 'Computer Science', 'Hindi'],
  senior: [
    'Physics',
    'Chemistry',
    'Mathematics',
    'Biology',
    'English',
    'Computer Science',
    'Accountancy',
    'Business Studies',
    'Economics',
    'History',
    'Political Science',
    'Geography',
  ],
};

export const CAREER_GOAL_SUGGESTIONS = [
  'Software Engineer',
  'Doctor',
  'Data Scientist',
  'Civil Services (UPSC)',
  'Chartered Accountant',
  'Law',
  'MBA',
  'Teacher',
  'AI/ML Engineer',
  'Mechanical Engineer',
  'Cyber Security',
  'Banking',
  'Defence (NDA/CDS)',
  'Nursing',
  'Pharmacy',
];

/**
 * Builds a clean POST /roadmap/wizard payload without fabricating skipped optional fields.
 */
export function buildWizardPayload(form = {}) {
  const payload = {};

  const career = String(form.desiredCareer || '').trim();
  const course = String(form.desiredCourse || '').trim();
  const eduLevel = String(form.educationLevel || '').trim();
  const stream = String(form.stream || '').trim();
  if (career) payload.desiredCareer = career;
  if (course) payload.desiredCourse = course;
  if (eduLevel) payload.educationLevel = eduLevel;
  if (stream) payload.stream = stream;

  if (Array.isArray(form.focusSubjects)) {
    const subs = form.focusSubjects.map((s) => String(s).trim()).filter(Boolean);
    if (subs.length) payload.focusSubjects = subs;
  } else if (typeof form.focusSubjects === 'string' && form.focusSubjects.trim()) {
    const subs = form.focusSubjects.split(',').map((s) => s.trim()).filter(Boolean);
    if (subs.length) payload.focusSubjects = subs;
  }

  if (Array.isArray(form.targetExams)) {
    const exams = form.targetExams.map((e) => String(e).trim()).filter(Boolean);
    if (exams.length) payload.targetExams = exams;
  } else if (typeof form.targetExams === 'string' && form.targetExams.trim()) {
    const exams = form.targetExams
      .split(',')
      .map((e) => e.trim())
      .filter(Boolean);
    if (exams.length) payload.targetExams = exams;
  }

  const district = String(form.district || '').trim();
  const state = String(form.state || '').trim();
  if (district) payload.district = district;
  if (state) payload.state = state;

  if (form.willingToRelocate === true || form.willingToRelocate === false) {
    payload.willingToRelocate = form.willingToRelocate;
  }

  if (form.budgetInr !== '' && form.budgetInr !== null && form.budgetInr !== undefined) {
    const num = Number(form.budgetInr);
    if (Number.isFinite(num) && num >= 0) {
      payload.budgetInr = num;
    }
  }

  if (form.dailyStudyHours !== '' && form.dailyStudyHours !== null && form.dailyStudyHours !== undefined) {
    const hrs = Number(form.dailyStudyHours);
    if (Number.isFinite(hrs) && hrs >= 1 && hrs <= 16) {
      payload.dailyStudyHours = hrs;
    }
  }

  if (form.preferredLanguage) payload.preferredLanguage = form.preferredLanguage;
  if (form.learningMode) payload.learningMode = form.learningMode;
  if (form.deviceAvailability) payload.deviceAvailability = form.deviceAvailability;

  return payload;
}

export function validateWizardForm(form = {}) {
  const career = String(form.desiredCareer || '').trim();
  const course = String(form.desiredCourse || '').trim();
  const isSchool = SCHOOL_EDUCATION_LEVEL_SET.has(String(form.educationLevel || '').trim());
  const hasSubjects = Array.isArray(form.focusSubjects)
    ? form.focusSubjects.length > 0
    : Boolean(String(form.focusSubjects || '').trim());
  const hasStream = Boolean(String(form.stream || '').trim());
  const hasExams = Array.isArray(form.targetExams)
    ? form.targetExams.length > 0
    : Boolean(String(form.targetExams || '').trim());

  if (!career && !course && !(isSchool && (hasSubjects || hasStream || hasExams))) {
    return 'Please enter a desired career or target course.';
  }
  if (form.dailyStudyHours !== '' && form.dailyStudyHours !== null && form.dailyStudyHours !== undefined) {
    const hrs = Number(form.dailyStudyHours);
    if (!Number.isFinite(hrs) || hrs < 1 || hrs > 16) {
      return 'Daily study hours must be between 1 and 16.';
    }
  }
  if (form.budgetInr !== '' && form.budgetInr !== null && form.budgetInr !== undefined) {
    const budget = Number(form.budgetInr);
    if (!Number.isFinite(budget) || budget < 0) {
      return 'Annual budget must be 0 or higher.';
    }
  }
  return null;
}

export function formatCurrencyInr(amount) {
  if (amount === null || amount === undefined || amount === '') {
    return 'Not specified (optional)';
  }
  const num = Number(amount);
  if (!Number.isFinite(num)) return 'Not specified (optional)';
  return `₹${num.toLocaleString('en-IN')}`;
}

export function formatMinutesLabel(minutes) {
  const mins = Number(minutes);
  if (!Number.isFinite(mins) || mins <= 0) return '0m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}
