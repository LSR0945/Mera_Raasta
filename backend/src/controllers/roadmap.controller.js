import mongoose from 'mongoose';
import Roadmap from '../models/Roadmap.js';
import Career from '../models/Career.js';
import StudentProfile from '../models/StudentProfile.js';
import { logActivity } from './activity.controller.js';
import { AppError, escapeRegex } from '../utils/helpers.js';
import { geminiCompleteAttempt, hasUsableGeminiKey } from '../utils/geminiPool.js';
import { matchGoalGuide } from '../utils/goalSubjects.js';
import {
  SCHOOL_EDUCATION_LEVELS,
  buildSchoolClassRoadmapNodes,
  canonicalizeSubjectName,
  normalizeSchoolLevel,
} from '../utils/schoolCurriculum.js';

// ═══ CAREER ROADMAPS — Har career ke liye alag roadmap ═══
// Yahan har career ke liye steps define hain — ye personalize hote hain user ki profile ke according
// Example: Software Engineer ke liye 12 steps, Doctor ke liye 5 steps etc.

const CAREER_ROADMAPS = {

  // ═══ SOFTWARE ENGINEER ROADMAP ═══
  // Agar user Software Engineer banna chahta hai to ye steps follow karega
  'software-engineer': (profile) => {
    const nodes = [];
    const hasSkills = (profile.skills || []).length > 0;  // Check: user ke paas koi skills hain?
    const isUG = ['undergraduate', 'postgraduate'].includes(profile.educationLevel);  // Check: user graduate hai?
    const budget = profile.budget || 'low';  // User ka budget — free resources ya paid?

    // STEP 1: Development environment setup
    // Sabse pehle tools install karo — VS Code, Git, terminal
    nodes.push({
      title: 'Set Up Your Learning Environment',
      description: 'Install necessary tools — code editor (VS Code), terminal, and a browser with developer tools.',
      type: 'setup', category: 'learning', difficulty: 'easy', estimatedDuration: '1 day',
      resources: [
        { title: 'VS Code Download', url: 'https://code.visualstudio.com', type: 'free' },
        { title: 'Git Setup Guide', url: 'https://git-scm.com/book', type: 'free' },
      ],
      tips: 'VS Code is the most popular editor. Install useful extensions like Prettier and ESLint.',
      whyThis: 'A proper development environment is essential before writing any code.',
      order: 1,
    });

    // STEP 2: Programming basics seekho
    // Agar user ke paas pehle se skills hain to thoda advanced level
    // Agar nahi hain to beginner se start
    nodes.push({
      title: 'Learn Programming Basics',
      description: hasSkills
        ? 'You already have some skills — let\'s strengthen your fundamentals in a programming language.'
        : 'Start with a beginner-friendly language like Python or JavaScript. Learn variables, loops, functions, and basic data structures.',
      type: 'education', category: 'learning', difficulty: 'easy', estimatedDuration: '2-3 months',
      resources: budget === 'low' || budget === 'medium'
        ? [
          { title: 'freeCodeCamp (Free)', url: 'https://freecodecamp.org', type: 'free' },
          { title: 'CS50 by Harvard (Free)', url: 'https://cs50.harvard.edu', type: 'free' },
          { title: 'CodeWithHarry (YouTube)', url: 'https://youtube.com/codewithharry', type: 'youtube' },
        ]
        : [
          { title: 'Udemy — 100 Days of Code', url: 'https://udemy.com', type: 'paid' },
          { title: 'Coursera — Python for Everybody', url: 'https://coursera.org', type: 'paid' },
        ],
      tips: 'Pick ONE language and stick with it. JavaScript is great for web, Python for AI/ML.',
      whyThis: 'Programming fundamentals are the building blocks of every software career.',
      order: 2,
    });

    // STEP 3: DSA (Data Structures & Algorithms)
    // Interview ke liye sabse zaroori — ye coding interview ka filter hai
    nodes.push({
      title: 'Learn Data Structures & Algorithms',
      description: 'Master arrays, linked lists, trees, graphs, sorting, and searching. This is the core of technical interviews.',
      type: 'education', category: 'learning', difficulty: 'hard', estimatedDuration: '3-4 months',
      resources: [
        { title: 'LeetCode (Free)', url: 'https://leetcode.com', type: 'free' },
        { title: 'Striver A2Z DSA Sheet', url: 'https://takeuforward.org/strivers-a2z-dsa-course/', type: 'free' },
        { title: 'NeetCode Roadmap', url: 'https://neetcode.io', type: 'free' },
      ],
      tips: 'Solve at least 2-3 problems daily. Start with easy, then medium, then hard.',
      whyThis: 'DSA is the #1 filter in technical interviews at top companies.',
      order: 3,
    });

    // STEP 4: Tech stack choose karo
    // Frontend, Backend, ya Full Stack — user ko choose karna hai
    nodes.push({
      title: 'Choose a Tech Stack',
      description: 'Pick a specialization based on your interests:',
      type: 'education', category: 'learning', difficulty: 'medium', estimatedDuration: '2 weeks',
      resources: [
        { title: 'Frontend: React.js', url: 'https://react.dev', type: 'free' },
        { title: 'Backend: Node.js', url: 'https://nodejs.org', type: 'free' },
        { title: 'Full Stack Roadmap', url: 'https://roadmap.sh', type: 'free' },
      ],
      tips: 'Frontend (React/Vue) for UI, Backend (Node/Django) for servers, DevOps for infrastructure.',
      whyThis: 'Specializing helps you stand out and build deeper expertise.',
      order: 4,
    });

    // STEP 5: Real projects banao
    // 3-5 real projects jo solve karein actual problems
    nodes.push({
      title: 'Build 3-5 Real Projects',
      description: 'Build projects that solve real problems — not just tutorial clones. Each project teaches you more than 10 tutorials.',
      type: 'project', category: 'project', difficulty: 'medium', estimatedDuration: '2-3 months',
      resources: [
        { title: 'Project Ideas', url: 'https://github.com/practical-tutorials/project-based-learning', type: 'free' },
        { title: 'GitHub for hosting', url: 'https://github.com', type: 'free' },
      ],
      tips: 'Projects: Todo app → Weather app → E-commerce → Chat app → Portfolio website',
      whyThis: 'Projects prove your skills to employers. A strong portfolio speaks louder than certificates.',
      order: 5,
    });

    // STEP 6: Git & GitHub seekho
    // Version control — har company use karti hai
    nodes.push({
      title: 'Learn Git & GitHub',
      description: 'Version control is non-negotiable. Learn branching, commits, pull requests, and collaboration.',
      type: 'skill', category: 'learning', difficulty: 'easy', estimatedDuration: '1 week',
      resources: [
        { title: 'Git Handbook', url: 'https://guides.github.com/activities/hello-world/', type: 'free' },
        { title: 'Oh Shit, Git!?', url: 'https://ohshitgit.com', type: 'free' },
      ],
      tips: 'Push all your projects to GitHub. Your GitHub profile is your resume for tech companies.',
      whyThis: 'Every company uses Git. It\'s essential for collaboration and code management.',
      order: 6,
    });

    // STEP 7: Portfolio banao
    // Professional portfolio website — resume ki jagah
    nodes.push({
      title: 'Build Your Portfolio',
      description: 'Create a professional portfolio website showcasing your best projects, skills, and contact info.',
      type: 'project', category: 'project', difficulty: 'medium', estimatedDuration: '1-2 weeks',
      resources: [
        { title: 'GitHub Pages (Free)', url: 'https://pages.github.com', type: 'free' },
        { title: 'Netlify (Free)', url: 'https://netlify.com', type: 'free' },
      ],
      tips: 'Keep it clean, mobile-friendly, and include links to your GitHub and live projects.',
      whyThis: 'A portfolio is your first impression. Make it count.',
      order: 7,
    });

    // STEP 8: Mock interviews practice karo
    // Interview se pehle practice zaroori hai
    nodes.push({
      title: 'Practice Mock Interviews',
      description: 'Practice coding interviews with peers or on platforms. Time yourself — most interviews give 30-45 min per problem.',
      type: 'interview', category: 'interview', difficulty: 'medium', estimatedDuration: '1 month',
      resources: [
        { title: 'Pramp (Free Mock Interviews)', url: 'https://pramp.com', type: 'free' },
        { title: 'InterviewBit', url: 'https://interviewbit.com', type: 'free' },
      ],
      tips: 'Practice explaining your thought process out loud. Interviewers care about HOW you think.',
      whyThis: 'Even great coders fail interviews if they can\'t communicate their approach.',
      order: 8,
    });

    // STEP 9: Internship ke liye apply karo
    // Real experience ke liye internship zaroori hai
    nodes.push({
      title: 'Apply for Internships',
      description: 'Start applying for internships. Even a 3-month internship adds massive value to your resume.',
      type: 'application', category: 'application', difficulty: 'medium', estimatedDuration: '1-2 months',
      resources: [
        { title: 'Internshala', url: 'https://internshala.com', type: 'platform' },
        { title: 'LinkedIn Jobs', url: 'https://linkedin.com/jobs', type: 'platform' },
        { title: 'AngelList', url: 'https://angel.co', type: 'platform' },
      ],
      tips: 'Apply to 10-20 places daily. Don\'t get discouraged by rejections — they\'re normal.',
      whyThis: 'Real-world experience is the best teacher and boosts your resume hugely.',
      order: 9,
    });

    // STEP 10: Resume banao
    // ATS-friendly resume — jo robot bhi padh sake
    nodes.push({
      title: 'Build Your Resume',
      description: 'Create a professional, ATS-friendly resume. Highlight projects, skills, and any experience.',
      type: 'resume', category: 'interview', difficulty: 'easy', estimatedDuration: '2-3 days',
      resources: [
        { title: 'Jake\'s Resume Template', url: 'https://github.com/jakegut/resume', type: 'free' },
        { title: 'Resume Checklist', url: 'https://candor.co/articles/resume-tips', type: 'free' },
      ],
      tips: 'Keep it to 1 page. Use action verbs. Quantify achievements (e.g., "Reduced load time by 40%").',
      whyThis: 'Your resume is the key that opens doors to interviews.',
      order: 10,
    });

    // STEP 11: Job ke liye apply karo
    // Ab full-time jobs ke liye apply karo
    nodes.push({
      title: 'Start Job Applications',
      description: 'Apply for full-time positions. Target companies that match your skills and interests.',
      type: 'application', category: 'application', difficulty: 'hard', estimatedDuration: '2-3 months',
      resources: [
        { title: 'LinkedIn', url: 'https://linkedin.com', type: 'platform' },
        { title: 'Naukri.com', url: 'https://naukri.com', type: 'platform' },
        { title: 'Glassdoor', url: 'https://glassdoor.com', type: 'platform' },
      ],
      tips: 'Customize your resume for each job. Apply to 10+ companies daily. Follow up after 1 week.',
      whyThis: 'Consistent application is the key. Most people give up too early.',
      order: 11,
    });

    // STEP 12: Never stop learning
    // Technology badalta rehta hai — hamesha seekhte raho
    nodes.push({
      title: 'Never Stop Learning',
      description: 'Technology evolves fast. Stay updated with new tools, frameworks, and industry trends.',
      type: 'skill', category: 'learning', difficulty: 'easy', estimatedDuration: 'Ongoing',
      resources: [
        { title: 'Dev.to', url: 'https://dev.to', type: 'free' },
        { title: 'Hacker News', url: 'https://news.ycombinator.com', type: 'free' },
        { title: 'Tech YouTube Channels', url: 'https://youtube.com', type: 'youtube' },
      ],
      tips: 'Read 1-2 articles daily. Attend webinars. Join tech communities.',
      whyThis: 'The best developers never stop learning. It\'s what keeps you relevant.',
      order: 12,
    });

    return nodes;
  },

  // ═══ DATA SCIENTIST ROADMAP ═══
  // Agar user Data Scientist banna chahta hai
  'data-scientist': (profile) => {
    const budget = profile.budget || 'low';
    return [
      { title: 'Strengthen Math Foundations', description: 'Build strong basics in Linear Algebra, Calculus, and Probability — these are the backbone of Data Science.', type: 'education', category: 'learning', difficulty: 'medium', estimatedDuration: '1-2 months', resources: [{ title: 'Khan Academy (Free)', url: 'https://khanacademy.org', type: 'free' }], tips: 'Focus on matrix operations, derivatives, and Bayes theorem.', whyThis: 'Math is the language of machine learning. Without it, models are just black boxes.', order: 1 },
      { title: 'Learn Python for Data Science', description: 'Master Python with libraries: NumPy, Pandas, Matplotlib, Seaborn.', type: 'education', category: 'learning', difficulty: 'medium', estimatedDuration: '2 months', resources: budget === 'low' ? [{ title: 'Kaggle Learn (Free)', url: 'https://kaggle.com/learn', type: 'free' }] : [{ title: 'Coursera — IBM Data Science', url: 'https://coursera.org', type: 'paid' }], tips: 'Practice with real datasets on Kaggle.', whyThis: 'Python is the #1 language for data science. These libraries handle 90% of data work.', order: 2 },
      { title: 'Learn Statistics & Probability', description: 'Understand descriptive stats, hypothesis testing, distributions, A/B testing.', type: 'education', category: 'learning', difficulty: 'medium', estimatedDuration: '1 month', resources: [{ title: 'StatQuest (YouTube)', url: 'https://youtube.com/statquest', type: 'youtube' }], tips: 'StatQuest makes statistics visual and easy to understand.', whyThis: 'Statistics helps you validate your findings and avoid false conclusions.', order: 3 },
      { title: 'Learn SQL for Data', description: 'Master SQL queries, joins, subqueries, window functions for data extraction.', type: 'skill', category: 'learning', difficulty: 'easy', estimatedDuration: '2 weeks', resources: [{ title: 'SQLBolt (Free)', url: 'https://sqlbolt.com', type: 'free' }, { title: 'W3Schools SQL', url: 'https://w3schools.com/sql', type: 'free' }], tips: 'Practice writing queries daily. SQL is asked in every data science interview.', whyThis: 'SQL is how you extract data from databases — a daily tool for data scientists.', order: 4 },
      { title: 'Learn Machine Learning Basics', description: 'Understand regression, classification, clustering, decision trees, and model evaluation.', type: 'education', category: 'learning', difficulty: 'hard', estimatedDuration: '3 months', resources: [{ title: 'Andrew Ng ML Course (Free)', url: 'https://coursera.org/learn/machine-learning', type: 'free' }, { title: 'Scikit-learn Docs', url: 'https://scikit-learn.org', type: 'free' }], tips: 'Andrew Ng\'s course is the gold standard. Take notes and implement every algorithm.', whyThis: 'ML is the core of data science. These algorithms help you make predictions from data.', order: 5 },
      { title: 'Build 5 Data Projects', description: 'Work on real datasets: EDA, visualization, ML models. Publish on Kaggle and GitHub.', type: 'project', category: 'project', difficulty: 'medium', estimatedDuration: '2-3 months', resources: [{ title: 'Kaggle Datasets', url: 'https://kaggle.com/datasets', type: 'free' }], tips: 'Start with Titanic dataset, then move to more complex ones. Document your process.', whyThis: 'Projects demonstrate your ability to extract insights from real data.', order: 6 },
      { title: 'Learn Deep Learning Basics', description: 'Introduction to neural networks, CNNs, RNNs, and transformers.', type: 'education', category: 'learning', difficulty: 'hard', estimatedDuration: '2 months', resources: [{ title: 'Fast.ai (Free)', url: 'https://fast.ai', type: 'free' }, { title: 'Deep Learning Specialization', url: 'https://coursera.org', type: 'paid' }], tips: 'Start with fast.ai — it\'s practical and project-based.', whyThis: 'Deep learning powers modern AI — image recognition, NLP, and more.', order: 7 },
      { title: 'Build Portfolio & Resume', description: 'Create a data science portfolio with 5+ projects. Highlight impact and insights.', type: 'resume', category: 'interview', difficulty: 'easy', estimatedDuration: '1 week', resources: [{ title: 'GitHub Pages', url: 'https://pages.github.com', type: 'free' }], tips: 'For each project: problem → approach → results → insights. Use visualizations.', whyThis: 'A portfolio proves you can do the job, not just talk about it.', order: 8 },
      { title: 'Apply for Internships/Jobs', description: 'Apply for data analyst, data scientist, or ML engineer roles.', type: 'application', category: 'application', difficulty: 'medium', estimatedDuration: '2-3 months', resources: [{ title: 'LinkedIn', url: 'https://linkedin.com', type: 'platform' }, { title: 'Kaggle Jobs', url: 'https://kaggle.com/jobs', type: 'platform' }], tips: 'Apply to 10+ places daily. Tailor your resume for each role.', whyThis: 'Getting your first data science role is the hardest — persistence is key.', order: 9 },
    ];
  },

  // ═══ DOCTOR (MBBS) ROADMAP ═══
  // Agar user Doctor banna chahta hai — FULL detail: kitne subject, kitne hour,
  // kaise padhna hai, NEET pattern, MBBS phases — sab kuch step ke andar.
  'doctor': (profile) => {
    const budget = profile.budget || 'low';
    const is10th = profile.educationLevel === '10th';
    return [
      // STEP 1: School foundation — subjects + hours
      {
        title: 'Class 11-12 PCB — Strong Foundation',
        description: `Total 3 core subjects: Physics, Chemistry, Biology (PCB) + English as 4th subject.${is10th ? ' You are in Class 10 — take Science (PCB) stream after 10th.' : ''}

Daily study plan (5-6 hours):
• Biology — 2 hours (read NCERT line-by-line, label every diagram)
• Physics — 1.5 hours (understand concepts + solve 20-30 numericals)
• Chemistry — 1.5 hours (Physical = practice, Organic = reactions, Inorganic = NCERT)

Target: 85%+ in Class 12. NEET eligibility needs 50% marks in PCB (40% for reserved categories).`,
        type: 'education', category: 'learning', difficulty: 'hard', estimatedDuration: '2 years',
        resources: [
          { title: 'NCERT Books (Free)', url: 'https://ncert.nic.in', type: 'free' },
          { title: 'NCERT Solutions', url: 'https://www.learncbse.in', type: 'free' },
        ],
        tips: 'NCERT is the bible for NEET — do not skip a single line, especially Biology. Make one-page short notes per chapter. Revise all formulas every Sunday.',
        whyThis: 'NEET is fully NCERT-based. 80%+ questions come directly or indirectly from NCERT — strong school basics = selection.',
        order: 1,
      },

      // STEP 2: NEET pattern — kitne subject, kitne marks
      {
        title: 'Know the NEET Syllabus & Exam Pattern',
        description: `NEET has only 3 subjects: Physics, Chemistry, Biology.

Exam pattern (total 180 questions, 720 marks):
• Biology — 90 questions (360 marks, 50% weightage)
• Physics — 45 questions (180 marks, 25% weightage)
• Chemistry — 45 questions (180 marks, 25% weightage)
• No negative marking in boards; NEET has -1 for wrong answer

Syllabus = full NCERT Class 11 + 12 PCB (about 97 chapters total).
Age limit: 17-25 years (5 years relaxation for reserved categories).`,
        type: 'education', category: 'learning', difficulty: 'hard', estimatedDuration: '1 month',
        resources: [
          { title: 'NEET Official Website', url: 'https://neet.nta.nic.in', type: 'free' },
          { title: 'NCERT Full Syllabus', url: 'https://ncert.nic.in', type: 'free' },
        ],
        tips: 'Biology gives the highest marks with least effort — target 300+/360 in Biology first, then Physics and Chemistry.',
        whyThis: 'Strategy follows the pattern. Knowing weightage tells you exactly where to spend hours.',
        order: 2,
      },

      // STEP 3: Daily hour-wise study plan
      {
        title: 'Daily Study Plan for NEET (7-8 hours/day)',
        description: `Hour-wise daily routine (self-study on top of school/coaching):

• Biology — 2.5 to 3 hours (read + revise NCERT, practice 90 MCQs)
• Physics — 2 hours (learn concept, then solve 30-40 numericals)
• Chemistry — 2 hours:
    - Physical Chemistry — 45 min (formula + numerical practice)
    - Organic Chemistry — 45 min (reaction mechanisms, name reactions)
    - Inorganic Chemistry — 30 min (pure NCERT reading)
• Revision + MCQ practice — 1 hour

Weekly plan:
• Monday to Saturday — chapter-wise study + 100 MCQs daily
• Sunday — full-length mock test + analysis of mistakes`,
        type: 'education', category: 'learning', difficulty: 'hard', estimatedDuration: '1-2 years',
        resources: [
          { title: 'Physics Wallah (Free)', url: 'https://physicswallah.com', type: 'free' },
          { title: 'NTA Abhyas App (Free mocks)', url: 'https://dwet.abhyas.cbse.nic.in', type: 'free' },
          { title: 'Khan Academy', url: 'https://khanacademy.org', type: 'free' },
        ],
        tips: 'Consistency beats intensity. 7 focused hours daily for 2 years beats 16 hours for 2 months. Track every mock test score and fix weak chapters.',
        whyThis: 'NEET is a game of revision + practice, not just reading. A fixed hour-wise plan removes confusion and builds speed.',
        order: 3,
      },

      // STEP 4: NEET exam
      {
        title: 'Crack NEET & Get a Medical Seat',
        description: `Give NEET (held once a year, May) and secure a government medical college seat.

Cut-off reality (general category):
• 600+ marks → good government MBBS college
• 550-600 → state quota / private colleges
• Below 500 → BDS, BAMS, BHMS or drop year

After the result: apply through MCC (All India Quota) + your state counselling for seat allotment.`,
        type: 'education', category: 'interview', difficulty: 'hard', estimatedDuration: '1-2 years',
        resources: [
          { title: 'MCC Counselling', url: 'https://mcc.nic.in', type: 'free' },
          { title: 'Previous Year Papers', url: 'https://nta.ac.in', type: 'free' },
        ],
        tips: 'Solve 10 years of previous papers — repeat questions come. In the exam, attempt Biology first (30-35 min), then Chemistry, then Physics last with -1 negative marking in mind.',
        whyThis: 'NEET rank decides your college. Better college = better patients, better training, better career.',
        order: 4,
      },

      // STEP 5: MBBS subjects overview — total kitne subject
      {
        title: 'MBBS — Total 19 Subjects (4.5 years + 1 year internship)',
        description: `MBBS me kul 19 subjects hote hain, 4 phases me divided:

PHASE 1 — Pre-Clinical (Year 1): 3 subjects
1. Anatomy  2. Biochemistry  3. Physiology

PHASE 2 — Para-Clinical (Year 2): 4 subjects
4. Pathology  5. Pharmacology  6. Microbiology  7. Forensic Medicine & Toxicology

PHASE 3 — Clinical (Year 3): 3 subjects
8. Community Medicine (PSM)  9. Ophthalmology  10. ENT

FINAL YEAR: 9 subjects
11. General Medicine  12. General Surgery  13. Obstetrics & Gynecology
14. Pediatrics  15. Orthopedics  16. Dermatology  17. Psychiatry
18. Radio-diagnosis  19. Anaesthesia

Total = 19 subjects + 1 year rotating internship = 5.5 years`,
        type: 'education', category: 'learning', difficulty: 'hard', estimatedDuration: '4.5 years',
        resources: [
          { title: 'MBBS Syllabus (NMC)', url: 'https://www.nmc.org.in', type: 'free' },
          { title: 'Anatomy Atlas (Free)', url: 'https://anatomy.tv', type: 'free' },
        ],
        tips: 'Pass every professional exam in first attempt — backlogs in Anatomy or Pharmacology delay your degree. Each year has its own final exam (prof).',
        whyThis: 'This is your entire MBBS map — knowing all 19 subjects and their order helps you plan study and never feel lost.',
        order: 5,
      },

      // STEP 6: MBBS kaise padhein — routine
      {
        title: 'How to Study in MBBS — Daily Routine',
        description: `MBBS daily routine (typical):
• Lectures — 9 AM to 12 PM
• Practicals / Hospital postings — 12 PM to 4 PM
• Self-study — 2 to 3 hours at night

Subject-wise study method:
• Anatomy — draw diagrams daily + use atlas (100% visual subject, revise weekly)
• Physiology — understand mechanisms, make flowcharts
• Biochemistry — pathways + tables (cycles, enzymes)
• Pathology — read Robbins, make disease-wise notes
• Pharmacology — learn drug classification tables (biggest subject)
• Microbiology — organism + disease tables
• Clinical subjects — attend postings seriously, examine patients, read case sheets`,
        type: 'education', category: 'learning', difficulty: 'hard', estimatedDuration: 'Ongoing',
        resources: [
          { title: 'Marrow / Prepladder (PG prep)', url: 'https://marrowmed.com', type: 'paid' },
          { title: 'Pathoma (Pathology)', url: 'https://pathoma.com', type: 'paid' },
        ],
        tips: 'MBBS is not like school — understanding beats memorizing. Daily 2-3 hrs regular study is enough if consistent. Anatomy needs daily revision or you forget in 1 week.',
        whyThis: 'MBBS syllabus is huge (19 subjects) — only a proper daily routine prevents backlog and exam stress.',
        order: 6,
      },

      // STEP 7: Internship
      {
        title: 'Complete 1-Year Rotating Internship',
        description: `After 4.5 years of MBBS, you do 1 year of paid internship in a hospital with rotating postings:

• Medicine — 2 months  • Surgery — 2 months  • OBG — 2 months
• Pediatrics — 1 month  • Orthopedics — 1 month  • Community Medicine — 2 months
• Electives (Eye/ENT/Skin/Psychiatry) — 1 month

Stipend: approx ₹20,000-25,000/month (varies by state).
This is where you actually learn to handle real patients under supervision.`,
        type: 'practice', category: 'practice', difficulty: 'medium', estimatedDuration: '1 year',
        resources: [{ title: 'NMC Internship Rules', url: 'https://www.nmc.org.in', type: 'free' }],
        tips: 'Take every posting seriously — this 1 year shapes your clinical skills more than any textbook. Learn suturing, injections, catheterisation, patient communication.',
        whyThis: 'Internship turns you from a student into a practising doctor — real patients, real decisions.',
        order: 7,
      },

      // STEP 8: PG
      {
        title: 'NEET-PG / NEXT → MD or MS (3 years)',
        description: `After MBBS + internship, give NEET-PG (or NEXT as per new rules) to choose a specialization:

• MD (Doctor of Medicine) — medical side: General Medicine, Pediatrics, Radiology, Dermatology, Psychiatry
• MS (Master of Surgery) — surgical side: General Surgery, Orthopedics, ENT, Ophthalmology
• Super-specialization later: DM (Cardiology, Neurology) / MCh (Neurosurgery, Urology)

MD/MS duration: 3 years.`,
        type: 'education', category: 'learning', difficulty: 'hard', estimatedDuration: '3 years',
        resources: [
          { title: 'NBE Official', url: 'https://natboard.edu.in', type: 'free' },
        ],
        tips: 'Start PG preparation during final-year MBBS using MCQ apps. Choose specialization by interest — you will do it for 30+ years.',
        whyThis: 'Without PG, MBBS doctors get limited roles in cities. PG decides your specialty, salary and life style.',
        order: 8,
      },

      // STEP 9: Specialization choice
      {
        title: 'Choose Your Specialization Wisely',
        description: `Popular specializations and their character:

• High salary + heavy work: Cardiology, Neurology, Orthopedics, Surgery
• Balanced lifestyle: Radiology, Dermatology, Ophthalmology, ENT, Psychiatry
• Always in demand: General Medicine, Pediatrics, Gynecology
• Growing field: Emergency Medicine, Oncology, Public Health

MD/MS seats come through NEET-PG rank; super-specialization (DM/MCh) after that.`,
        type: 'education', category: 'learning', difficulty: 'hard', estimatedDuration: 'Research 1-2 months',
        resources: [{ title: 'Career in Medicine Guide', url: 'https://nmc.org.in', type: 'free' }],
        tips: 'Do a hospital observership before choosing. Salary matters, but daily work-life for 30 years matters more.',
        whyThis: 'Specialization defines your day-to-day work, income and future — pick with information, not hype.',
        order: 9,
      },

      // STEP 10: Practice
      {
        title: 'Get Registered & Start Practice',
        description: `Final steps:
1. Register with State Medical Council / NMC → get your MBBS license
2. Choose your path:
   • Government job (PG after, or MBBS-level MO posts)
   • Private hospital job
   • Own clinic / nursing home
   • Higher studies (DM/MCh abroad or in India)

Average earnings:
• MBBS fresher (rural MO): ₹5-8 LPA
• MD/MS specialist: ₹10-30 LPA
• Senior specialist / own clinic: ₹30 LPA+`,
        type: 'application', category: 'application', difficulty: 'medium', estimatedDuration: 'Ongoing',
        resources: [{ title: 'NMC Registration', url: 'https://www.nmc.org.in', type: 'free' }],
        tips: 'Keep your registration active, attend CME programs, and never stop learning — medicine changes every year.',
        whyThis: 'Registration is your legal identity as a doctor — after that every patient you treat is your career.',
        order: 10,
      },
    ];
  },

  // ═══ DEFAULT ROADMAP ═══
  // Agar career ka specific roadmap nahi hai to user ke goal + profile ke hisaab se dynamic roadmap banao
  default: (profile) => {
    const goal = profile.careerGoal || 'Your Chosen Career';
    const level = profile.educationLevel || 'your current level';
    const streamInfo = profile.stream ? ` (Stream/Subjects: ${profile.stream})` : '';
    const interestList = (profile.interests || []).length ? profile.interests.join(', ') : '';
    const isFree = !profile.budget || profile.budget === 'low' || profile.budget === 'medium';

    return [
      {
        title: `Understand the Path to ${goal}`,
        description: `Starting from ${level}${streamInfo}, map out the exact qualifications, entrance exams, and eligibility required to become a ${goal}.`,
        type: 'profile',
        category: 'learning',
        difficulty: 'easy',
        estimatedDuration: '1 week',
        resources: [
          { title: 'National Career Service (India)', url: 'https://www.ncs.gov.in', type: 'free' },
        ],
        tips: `Write down your target milestone for becoming a ${goal} and talk to 1-2 seniors or mentors in this field.`,
        whyThis: `Starting with clarity from ${level} prevents wasted effort and keeps you on the right track.`,
        order: 1,
      },
      {
        title: `Build Strong Foundations for ${goal}`,
        description: `Focus on the core school/college subjects${streamInfo} and foundational knowledge needed for ${goal}.${interestList ? ` Connect your interests (${interestList}) with your daily study.` : ''}`,
        type: 'education',
        category: 'learning',
        difficulty: 'easy',
        estimatedDuration: '1-2 months',
        resources: isFree
          ? [
              { title: 'SWAYAM Free Courses', url: 'https://swayam.gov.in', type: 'free' },
              { title: 'DIKSHA / NCERT Portal', url: 'https://diksha.gov.in', type: 'free' },
            ]
          : [
              { title: 'Coursera Guided Courses', url: 'https://coursera.org', type: 'paid' },
            ],
        tips: 'Dedicate 1-2 hours daily to building rock-solid fundamentals before jumping to advanced topics.',
        whyThis: 'Strong fundamentals make competitive exams and advanced skills much easier.',
        order: 2,
      },
      {
        title: `Master Core Skills for ${goal}`,
        description: `Identify and practice the top 3-4 practical skills required to succeed as a ${goal}.`,
        type: 'skill',
        category: 'learning',
        difficulty: 'medium',
        estimatedDuration: '2-3 months',
        resources: [
          { title: 'YouTube Learning Playlists', url: 'https://youtube.com', type: 'youtube' },
        ],
        tips: 'Learn by doing — take notes, solve practice sets, and track weekly progress.',
        whyThis: `Practical skills separate top ${goal} candidates from average applicants.`,
        order: 3,
      },
      {
        title: 'Entrance Exams, Certifications & Eligibility',
        description: `Prepare for key entrance tests, certifications, or degree admissions required for ${goal} after ${level}.`,
        type: 'course',
        category: 'practice',
        difficulty: 'medium',
        estimatedDuration: '2-4 months',
        resources: [
          { title: 'National Testing Agency (NTA)', url: 'https://nta.ac.in', type: 'free' },
        ],
        tips: 'Solve previous 5 years question papers and take timed mock tests every week.',
        whyThis: 'Good exam/certification scores open doors to the best colleges and opportunities.',
        order: 4,
      },
      {
        title: `Real-World Projects & Practical Experience`,
        description: `Apply what you learned for ${goal} through hands-on projects, competitions, internships, or volunteering.`,
        type: 'project',
        category: 'project',
        difficulty: 'medium',
        estimatedDuration: '2-3 months',
        resources: [
          { title: 'Internshala', url: 'https://internshala.com', type: 'platform' },
        ],
        tips: 'Document every project or achievement in a portfolio or resume.',
        whyThis: 'Real-world experience builds confidence and makes your profile stand out.',
        order: 5,
      },
      {
        title: `Build Portfolio, Network & Apply`,
        description: `Create a strong resume, connect with mentors/professionals in ${goal}, and apply for top colleges, scholarships, or entry roles.`,
        type: 'application',
        category: 'application',
        difficulty: 'medium',
        estimatedDuration: '1-2 months',
        resources: [
          { title: 'LinkedIn', url: 'https://linkedin.com', type: 'platform' },
        ],
        tips: 'Practice mock interviews and get your resume reviewed by a mentor.',
        whyThis: 'Consistent applications and networking turn your preparation into real results.',
        order: 6,
      },
    ];
  },
};

// ═══ INTEREST TO CAREER MAPPING ═══
// User ki interests ke hisaab se best career suggest karo
// Har interest government-aligned stream ka career map hai
const INTEREST_CAREER_MAP = {
  'Computer Science': 'software-engineer', 'Information Technology': 'software-engineer',
  'Web Development': 'software-engineer', 'App Development': 'software-engineer',
  'Data Science': 'data-scientist', 'Artificial Intelligence': 'data-scientist',
  'Machine Learning': 'data-scientist', 'Cyber Security': 'software-engineer',
  'Cloud Computing': 'software-engineer', 'DevOps': 'software-engineer',
  'Software Engineering': 'software-engineer', 'Blockchain': 'software-engineer',
  'Physics': 'data-scientist', 'Mathematics': 'data-scientist',
  'Medicine (MBBS)': 'doctor', 'Dentistry (BDS)': 'doctor',
  'Ayurveda (BAMS)': 'doctor', 'Homeopathy (BHMS)': 'doctor',
  'Nursing': 'doctor', 'Pharmacy': 'doctor', 'Physiotherapy': 'doctor',
  'Fashion Design': 'software-engineer', 'Interior Design': 'software-engineer',
  'Graphic Design': 'software-engineer', 'UX/UI Design': 'software-engineer',
  'Animation': 'software-engineer', 'Film Making': 'software-engineer',
  'Agriculture': 'default', 'Horticulture': 'default',
  'Law (LLB)': 'default', 'MBA': 'default', 'BBA': 'default',
  'Commerce': 'default', 'Economics': 'default', 'Finance': 'default',
  'Teaching': 'default', 'Journalism': 'default',
  'Technology': 'software-engineer', 'Science': 'data-scientist',
  'Healthcare': 'doctor', 'Engineering': 'software-engineer',
  'Business': 'default', 'Design': 'software-engineer', 'Arts': 'default',
};

// ═══ getUserProfile — User ka profile fetch karo ═══
async function getUserProfile(userId) {
  try {
    const profile = await StudentProfile.findOne({ user: userId });
    return profile || {};
  } catch {
    return {};
  }
}

// ═══ getSuggestedCareer — Interests se best career suggest karo ═══
// User ki pehli interest ke hisaab se career dhundho
function getSuggestedCareer(interests) {
  for (const interest of interests) {
    if (INTEREST_CAREER_MAP[interest]) return INTEREST_CAREER_MAP[interest];
  }
  return 'default';  // Agar koi match na ho to default career
}

// ═══ generateAutoRoadmap — Automatically roadmap banao ═══
// Onboarding complete hone pe ya roadmap page pe aane pe auto-generate hota hai
async function generateAutoRoadmap(userId, profile) {
  const interests = profile.interests || [];
  const careerSlug = getSuggestedCareer(interests);  // Interest se career dhundho

  const profileData = {
    educationLevel: profile.educationLevel || '',
    stream: profile.stream || profile.twelfthMarks?.stream || '',
    skills: (profile.skills || []).map(s => s.name || s),
    interests: profile.interests || [],
    budget: profile.budget || 'low',
  };

  // Career ka data database se lao (agar hai to)
  let careerDoc = await Career.findOne({ slug: careerSlug });
  if (!careerDoc) careerDoc = await Career.findOne({ isActive: true });

  // Personalized nodes generate karo (Class 9-12 schooling stage ko priority)
  const schoolLevel = normalizeSchoolLevel(profileData.educationLevel);
  let nodes;
  if (SCHOOL_EDUCATION_LEVELS.has(schoolLevel)) {
    const built = buildSchoolClassRoadmapNodes({
      classLevel: schoolLevel,
      stream: profileData.stream,
      goal: careerSlug !== 'default' ? careerSlug.replace(/-/g, ' ') : '',
      interests: profileData.interests,
    });
    nodes = built.nodes;
  } else {
    nodes = generatePersonalizedNodes(careerSlug, profileData);
  }

  // Milestones initialize karo
  const milestones = [
    { percent: 25, reached: false },
    { percent: 50, reached: false },
    { percent: 75, reached: false },
    { percent: 100, reached: false },
  ];

  // Career title nikalo
  const careerTitles = {
    'software-engineer': 'Software Engineer',
    'data-scientist': 'Data Scientist',
    'doctor': 'Doctor',
    'default': 'Your Career',
  };
  const careerTitle = careerTitles[careerSlug] || 'Your Career';

  // Purana roadmap delete karo
  await Roadmap.deleteMany({ student: userId });

  // Naya roadmap create karo
  const stages = computeStagesFromNodes(nodes);
  const roadmap = await Roadmap.create({
    student: userId,
    career: careerDoc?._id || null,
    title: `Path to ${careerTitle}`,
    description: `Your personalized roadmap to become a ${careerTitle}`,
    nodes,
    milestones,
    overallProgress: 0,
    userProfile: profileData,
    stages,
  });


  logActivity(userId, 'Auto-generated personalized roadmap', 'roadmap', { career: careerTitle, steps: nodes.length, interests });

  return roadmap;
}

// ═══ generatePersonalizedNodes — Personalized roadmap banao ═══
// Career slug ke hisaab se sahi generator function dhundho aur user ki profile pass karo
function generatePersonalizedNodes(careerSlug, profile) {
  const generator = CAREER_ROADMAPS[careerSlug] || CAREER_ROADMAPS.default;
  // Agar specific career ka roadmap hai to wo use karo, warna default
  return generator(profile);
}

// ═══ getMyRoadmap — User ka roadmap lao ═══
// GET /roadmap — current logged-in user ka roadmap fetch karo
// Agar roadmap nahi hai aur onboarding complete hai to auto-generate karo
export const getMyRoadmap = async (req, res, next) => {
  try {
    // Career ka title aur icon bhi lao populate se
    let roadmap = await Roadmap.findOne({ student: req.user._id }).populate('career', 'title slug icon');

    // Agar roadmap nahi hai to check karo — kya onboarding complete hai?
    if (!roadmap) {
      const profile = await getUserProfile(req.user._id);
      // Agar profile hai aur interests hain to auto-generate roadmap
      if (profile && profile.interests && profile.interests.length > 0 && profile.onboardingCompleted) {
        roadmap = await generateAutoRoadmap(req.user._id, profile);
      }
    } else if (roadmap.nodes?.length > 0 && (!roadmap.stages || roadmap.stages.length === 0)) {
      roadmap.stages = computeStagesFromNodes(roadmap.nodes);
      try {
        await Roadmap.updateOne({ _id: roadmap._id }, { $set: { stages: roadmap.stages } });
      } catch { /* non-fatal lazy backfill */ }
    }

    res.status(200).json({ success: true, data: { roadmap } });
  } catch (error) {
    // Agar purana roadmap corrupt hai (wrong schema) to use delete karo
    if (error.name === 'CastError' || error.name === 'ValidationError') {
      try {
        await Roadmap.deleteMany({ student: req.user._id });
        res.status(200).json({ success: true, data: { roadmap: null } });
      } catch { next(error); }
    } else { next(error); }
  }
};

// ═══ createRoadmap — Naya personalized roadmap banao ═══
// POST /roadmap — automatically user ki profile se roadmap ban jayega
// careerId optional hai — agar na de to interests se auto-detect hoga
export const createRoadmap = async (req, res, next) => {
  try {
    const { careerId } = req.body;

    if (careerId !== undefined && careerId !== null && careerId !== '' && !mongoose.Types.ObjectId.isValid(careerId)) {
      return res.status(400).json({ success: false, message: 'Invalid careerId' });
    }

    // User ka profile lao
    const profile = await getUserProfile(req.user._id);
    if (!profile || !profile.onboardingCompleted) {
      return res.status(400).json({ success: false, message: 'Please complete onboarding first' });
    }

    const profileData = {
      educationLevel: profile.educationLevel || '',
      stream: profile.stream || profile.twelfthMarks?.stream || '',
      skills: (profile.skills || []).map(s => s.name || s),
      interests: profile.interests || [],
      budget: profile.budget || 'low',
    };

    // Agar careerId diya hai to use karo, warna interests se auto-detect karo
    let careerSlug;
    let careerDoc;

    if (careerId) {
      careerDoc = await Career.findById(careerId);
      careerSlug = careerDoc?.slug || 'default';
    } else {
      careerSlug = getSuggestedCareer(profile.interests || []);
      careerDoc = await Career.findOne({ slug: careerSlug });
      if (!careerDoc) careerDoc = await Career.findOne({ isActive: true });
    }

    // Personalized nodes generate karo (Class 9-12 schooling stage ko priority)
    const schoolLevel = normalizeSchoolLevel(profileData.educationLevel);
    const nodes = SCHOOL_EDUCATION_LEVELS.has(schoolLevel)
      ? buildSchoolClassRoadmapNodes({
          classLevel: schoolLevel,
          stream: profileData.stream,
          goal: careerDoc?.title || (careerSlug !== 'default' ? careerSlug.replace(/-/g, ' ') : ''),
          interests: profileData.interests,
        }).nodes
      : generatePersonalizedNodes(careerSlug, profileData);

    // Milestones initialize karo
    const milestones = [
      { percent: 25, reached: false },
      { percent: 50, reached: false },
      { percent: 75, reached: false },
      { percent: 100, reached: false },
    ];

    // Career title nikalo
    const careerTitles = {
      'software-engineer': 'Software Engineer',
      'data-scientist': 'Data Scientist',
      'doctor': 'Doctor',
      'default': 'Your Career',
    };
    const careerTitle = careerDoc?.title || careerTitles[careerSlug] || 'Your Career';

    // Purana roadmap delete karo
    await Roadmap.deleteMany({ student: req.user._id });

    // Stages calculate karo
    const stages = computeStagesFromNodes(nodes);

    // Naya roadmap save karo database mein
    const roadmap = await Roadmap.create({
      student: req.user._id,
      career: careerDoc?._id || null,
      title: `Path to ${careerTitle}`,
      description: `Your personalized roadmap to become a ${careerTitle}`,
      nodes,
      milestones,
      overallProgress: 0,
      userProfile: profileData,
      stages,
    });


    logActivity(req.user._id, 'Created personalized roadmap', 'roadmap', { career: careerTitle, steps: nodes.length });

    res.status(201).json({ success: true, message: 'Personalized roadmap created', data: { roadmap } });
  } catch (error) { next(error); }
};

// ═══ updateNodeProgress — Step ka status update karo ═══
// PUT /roadmap/node/:nodeId — koi step start karo ya complete karo
export const updateNodeProgress = async (req, res, next) => {
  try {
    const { nodeId } = req.params;
    const { status, progress } = req.body;

    if (!mongoose.Types.ObjectId.isValid(nodeId)) {
      return res.status(400).json({ success: false, message: 'Invalid nodeId' });
    }

    const validStatuses = ['pending', 'in_progress', 'completed'];
    if (status !== undefined && !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    let parsedProgress;
    if (progress !== undefined && progress !== null && progress !== '') {
      parsedProgress = Number(progress);
      if (!Number.isFinite(parsedProgress) || parsedProgress < 0 || parsedProgress > 100) {
        return res.status(400).json({ success: false, message: 'progress must be a number between 0 and 100' });
      }
    }

    // User ka roadmap dhoondo
    const roadmap = await Roadmap.findOne({ student: req.user._id });
    if (!roadmap) return res.status(404).json({ success: false, message: 'No roadmap found' });

    // Specific node dhoondo
    const node = roadmap.nodes.id(nodeId);
    if (!node) return res.status(404).json({ success: false, message: 'Node not found' });

    // Status aur progress update karo
    node.status = status || node.status;
    if (parsedProgress !== undefined) {
      node.progress = parsedProgress;
    } else if (node.status === 'completed') {
      node.progress = 100;
    } else if (node.status === 'pending') {
      node.progress = 0;
    }

    // Activity log mein note karo
    logActivity(req.user._id, `Updated step: ${node.title}`, 'roadmap', { step: node.title, status: node.status });

    // Overall progress calculate karo — kitne steps complete hue
    const completed = roadmap.nodes.filter(n => n.status === 'completed').length;
    roadmap.overallProgress = roadmap.nodes.length ? Math.round((completed / roadmap.nodes.length) * 100) : 0;

    // Milestones check karo — kya koi naya milestone pahuncha?
    if (roadmap.milestones) {
      roadmap.milestones.forEach(m => {
        if (!m.reached && roadmap.overallProgress >= m.percent) {
          m.reached = true;        // Milestone pahunch gaya!
          m.reachedAt = new Date();  // Kab pahuncha — time save karo
        }
      });
    }

    // Recompute & synchronize stages[] from nodes[] (Layer 2 synchronization)
    roadmap.stages = computeStagesFromNodes(roadmap.nodes, roadmap.stages);

    // Database mein save karo
    await roadmap.save();

    res.status(200).json({ success: true, message: 'Node updated', data: { roadmap } });
  } catch (error) {
    if (error.name === 'CastError' || error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: error.message || 'Invalid roadmap update' });
    }
    next(error);
  }
};

// AI-powered personalized roadmap generator (Gemini) — 6.5s timeout, fallback safe
async function generateAIRoadmapNodes({ careerGoal, educationLevel, stream, skills, interests, timeline, budget }) {
  if (!hasUsableGeminiKey() || !careerGoal) return null;

  const prompt = `Create a practical, step-by-step career roadmap for an Indian student.
Student Info:
- Career Goal (what they want to become): ${careerGoal}
- Current Class / Education Level: ${educationLevel || 'Not specified'}
- Current Stream / Subjects: ${stream || 'Not specified'}
- Current Skills: ${(skills || []).join(', ') || 'Beginner'}
- Interests / Strengths: ${(interests || []).join(', ') || 'Not specified'}
- Preferred Pace (Timeline): ${timeline || 'moderate'}
- Budget: ${budget || 'medium'}

Return ONLY a valid JSON array of 7 to 9 objects (no markdown, no explanation). Each object must have:
{
  "title": "Short clear step title",
  "description": "2-3 sentences tailored to the student's current class/stream and goal",
  "type": "one of: setup, education, course, project, skill, interview, application, milestone",
  "category": "one of: learning, project, practice, interview, application, milestone",
  "difficulty": "one of: easy, medium, hard",
  "estimatedDuration": "e.g. 2 weeks or 1-2 months",
  "resources": [{"title": "Resource Name", "url": "https://...", "type": "free or paid or youtube"}],
  "tips": "1 practical pro tip for the student",
  "whyThis": "1 sentence on why this step matters"
}`;

  try {
    const res = await geminiCompleteAttempt({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: { temperature: 0.6, maxOutputTokens: 2048 },
      timeoutMs: 6500,
    });
    if (!res.ok || !res.text) return null;

    const jsonMatch = res.text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]);
    if (!Array.isArray(parsed) || parsed.length < 3) return null;

    const validCategories = new Set(['learning', 'project', 'practice', 'interview', 'application', 'milestone']);
    const validDiffs = new Set(['easy', 'medium', 'hard']);
    const validResTypes = new Set(['free', 'paid', 'youtube', 'article', 'book', 'platform']);

    return parsed.slice(0, 10).map((item, idx) => ({
      title: String(item.title || `Step ${idx + 1}`).trim(),
      description: String(item.description || '').trim(),
      type: String(item.type || 'general').trim(),
      category: validCategories.has(item.category) ? item.category : 'learning',
      difficulty: validDiffs.has(item.difficulty) ? item.difficulty : 'medium',
      estimatedDuration: String(item.estimatedDuration || '2-4 weeks').trim(),
      resources: Array.isArray(item.resources)
        ? item.resources
            .filter((r) => r && r.title)
            .slice(0, 3)
            .map((r) => ({
              title: String(r.title).trim(),
              url: String(r.url || '').trim(),
              type: validResTypes.has(r.type) ? r.type : 'free',
            }))
        : [],
      tips: String(item.tips || '').trim(),
      whyThis: String(item.whyThis || '').trim(),
      status: 'pending',
      progress: 0,
      order: idx + 1,
    }));
  } catch {
    return null;
  }
}

// ═══ generateFromForm — Form se roadmap banao ═══
// POST /roadmap/generate — student apni info aur career goal dalta hai
// Backend uske hisaab se personalized roadmap generate karta hai
export const generateFromForm = async (req, res, next) => {
  try {
    const {
      careerGoal,
      educationLevel,
      currentClass,
      stream,
      skills,
      interests,
      specificInterests,
      timeline,
      budget,
    } = req.body;

    const cleanGoal = String(careerGoal || '').trim();
    if (!cleanGoal) {
      return res.status(400).json({ success: false, message: 'Please enter what you want to become (career goal).' });
    }

    // User ka profile lao
    const profile = await getUserProfile(req.user._id);

    const normalizeList = (val) => {
      if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
      if (typeof val === 'string') return val.split(',').map((v) => v.trim()).filter(Boolean);
      return [];
    };

    const resolvedEducation = String(educationLevel || currentClass || profile?.educationLevel || '').trim();
    const resolvedStream = String(stream || profile?.stream || '').trim();
    const resolvedSkills = normalizeList(skills).length > 0
      ? normalizeList(skills)
      : (profile?.skills || []).map((s) => s.name || s).filter(Boolean);
    const resolvedInterests = normalizeList(specificInterests || interests).length > 0
      ? normalizeList(specificInterests || interests)
      : (profile?.interests || []);

    const careerSlug = cleanGoal.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'default';

    const profileData = {
      careerGoal: cleanGoal,
      educationLevel: resolvedEducation,
      stream: resolvedStream,
      skills: resolvedSkills,
      interests: resolvedInterests,
      budget: budget || profile?.budget || 'medium',
      timeline: timeline || 'moderate',
    };

    // Career doc sirf tab attach karo jab exact slug match ho (unrelated career fallback mat lagao)
    const careerDoc = await Career.findOne({ slug: careerSlug });

    // Pehle AI se student ke exact goal + info ke hisaab se roadmap banao; fail ho to Class 9-12 / template fallback
    let nodes = await generateAIRoadmapNodes(profileData);
    if (!nodes) {
      const schoolLevel = normalizeSchoolLevel(resolvedEducation);
      if (SCHOOL_EDUCATION_LEVELS.has(schoolLevel)) {
        nodes = buildSchoolClassRoadmapNodes({
          classLevel: schoolLevel,
          stream: resolvedStream,
          focusSubjects: normalizeList(req.body?.focusSubjects || req.body?.subjects),
          goal: cleanGoal,
          interests: resolvedInterests,
        }).nodes;
      } else {
        nodes = generatePersonalizedNodes(careerSlug, profileData);
      }
      // Timeline ke hisaab se duration adjust karo
      if (timeline === 'fast') {
        nodes.forEach((n) => {
          if (n.estimatedDuration) n.estimatedDuration = n.estimatedDuration.replace(/(\d+)/, (m) => Math.max(1, Math.floor(parseInt(m, 10) * 0.6)));
        });
      } else if (timeline === 'relaxed') {
        nodes.forEach((n) => {
          if (n.estimatedDuration) n.estimatedDuration = n.estimatedDuration.replace(/(\d+)/, (m) => Math.ceil(parseInt(m, 10) * 1.5));
        });
      }
    }

    const milestones = [
      { percent: 25, reached: false }, { percent: 50, reached: false },
      { percent: 75, reached: false }, { percent: 100, reached: false },
    ];

    const careerTitles = {
      'software-engineer': 'Software Engineer',
      'data-scientist': 'Data Scientist',
      'doctor': 'Doctor',
    };
    const careerTitle = careerDoc?.title || careerTitles[careerSlug] || cleanGoal;

    await Roadmap.deleteMany({ student: req.user._id });

    const stages = computeStagesFromNodes(nodes);
    const roadmap = await Roadmap.create({
      student: req.user._id,
      career: careerDoc?._id || null,
      title: `Path to ${careerTitle}`,
      description: `Personalized ${timeline || 'moderate'}-paced roadmap to become a ${careerTitle}${resolvedEducation ? ` (from ${resolvedEducation})` : ''}`,
      nodes,
      milestones,
      overallProgress: 0,
      userProfile: {
        educationLevel: resolvedEducation,
        skills: resolvedSkills,
        interests: resolvedInterests,
        budget: profileData.budget,
      },
      stages,
    });


    logActivity(req.user._id, 'Generated roadmap from form', 'roadmap', {
      career: careerTitle,
      educationLevel: resolvedEducation,
      timeline,
      budget: profileData.budget,
      steps: nodes.length,
    });
    res.status(201).json({ success: true, message: 'Roadmap generated successfully', data: { roadmap } });
  } catch (error) { next(error); }
};

// ═══ updateRoadmap — Roadmap edit karo ═══
// PUT /roadmap — title, description, nodes update kar sakte ho
export const updateRoadmap = async (req, res, next) => {
  try {
    const { title, description, nodes: newNodes } = req.body;
    const roadmap = await Roadmap.findOne({ student: req.user._id });
    if (!roadmap) return res.status(404).json({ success: false, message: 'No roadmap found' });

    if (title !== undefined) roadmap.title = title;
    if (description !== undefined) roadmap.description = description;

    if (newNodes !== undefined) {
      if (!Array.isArray(newNodes)) {
        return res.status(400).json({ success: false, message: 'nodes must be an array' });
      }
      const validStatuses = new Set(['pending', 'in_progress', 'completed']);
      const validCategories = new Set(['learning', 'project', 'practice', 'interview', 'application', 'milestone']);
      const validDiffs = new Set(['easy', 'medium', 'hard']);
      const statusMap = {};
      roadmap.nodes.forEach(n => { statusMap[n._id.toString()] = { status: n.status, progress: n.progress }; });

      for (const n of newNodes) {
        if (!n || typeof n !== 'object' || !String(n.title || '').trim()) {
          return res.status(400).json({ success: false, message: 'Each roadmap node must have a non-empty title' });
        }
      }

      roadmap.nodes = newNodes.map((n, i) => {
        const preserved = statusMap[n._id] || { status: 'pending', progress: 0 };
        const resolvedStatus = validStatuses.has(n.status) ? n.status : preserved.status;
        const rawProg = n.progress !== undefined ? Number(n.progress) : preserved.progress;
        const clampedProg = Number.isFinite(rawProg) ? Math.min(100, Math.max(0, rawProg)) : (resolvedStatus === 'completed' ? 100 : 0);
        return {
          title: String(n.title).trim(),
          description: n.description || '',
          type: n.type || 'general',
          category: validCategories.has(n.category) ? n.category : 'learning',
          status: resolvedStatus,
          progress: resolvedStatus === 'completed' && n.progress === undefined ? 100 : clampedProg,
          difficulty: validDiffs.has(n.difficulty) ? n.difficulty : 'medium',
          estimatedDuration: n.estimatedDuration || '',
          resources: Array.isArray(n.resources) ? n.resources : [],
          tips: n.tips || '',
          whyThis: n.whyThis || '',
          order: i + 1,
        };
      });

      const completed = roadmap.nodes.filter(n => n.status === 'completed').length;
      roadmap.overallProgress = roadmap.nodes.length ? Math.round((completed / roadmap.nodes.length) * 100) : 0;
      roadmap.stages = computeStagesFromNodes(roadmap.nodes, roadmap.stages);
    }


    await roadmap.save();
    logActivity(req.user._id, 'Updated roadmap', 'roadmap', { title: roadmap.title });
    res.status(200).json({ success: true, message: 'Roadmap updated', data: { roadmap } });
  } catch (error) { next(error); }
};

// ═══ deleteRoadmap — Roadmap reset/delete karo ═══
// DELETE /roadmap — pura roadmap delete, user naya bana sake
export const deleteRoadmap = async (req, res, next) => {
  try {
    const roadmap = await Roadmap.findOneAndDelete({ student: req.user._id });
    if (!roadmap) return res.status(404).json({ success: false, message: 'No roadmap found' });
    logActivity(req.user._id, 'Reset roadmap', 'roadmap', { title: roadmap.title });
    res.status(200).json({ success: true, message: 'Roadmap deleted. You can now create a new one.' });
  } catch (error) { next(error); }
};

// ═══ computeStagesFromNodes (Pure synchronization function: Layer 1 nodes[] -> Layer 2 stages[]) ═══
export function computeStagesFromNodes(nodes = [], existingStages = []) {
  if (!nodes || nodes.length === 0) return [];

  const sortedNodes = [...nodes].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const hasExplicitStages = sortedNodes.some(
    (n) => Number.isInteger(n?.metadata?.stageIndex) && n.metadata.stageIndex >= 1
  );

  const stageBuckets = [];
  if (hasExplicitStages) {
    const grouped = new Map();
    sortedNodes.forEach((n) => {
      const idx = Number.isInteger(n?.metadata?.stageIndex) && n.metadata.stageIndex >= 1
        ? n.metadata.stageIndex
        : 1;
      if (!grouped.has(idx)) {
        grouped.set(idx, {
          stageIndex: idx,
          explicitTitle: n?.metadata?.stageTitle || '',
          stageNodes: [],
        });
      }
      grouped.get(idx).stageNodes.push(n);
    });
    Array.from(grouped.keys())
      .sort((a, b) => a - b)
      .forEach((k) => stageBuckets.push(grouped.get(k)));
  } else {
    const stageSize = Math.max(2, Math.ceil(sortedNodes.length / 3));
    const stagesCount = Math.ceil(sortedNodes.length / stageSize);
    for (let s = 0; s < stagesCount; s++) {
      const startIdx = s * stageSize;
      const endIdx = Math.min((s + 1) * stageSize, sortedNodes.length);
      stageBuckets.push({
        stageIndex: s + 1,
        explicitTitle: '',
        stageNodes: sortedNodes.slice(startIdx, endIdx),
      });
    }
  }

  const stageTitles = [
    'Foundations & Core Prerequisites',
    'Intermediate Skill Mastery & Practical Application',
    'Advanced Specialization & Industry Readiness',
    'Final Assessment, Portfolio & Placements',
  ];

  const stages = [];

  stageBuckets.forEach((bucket, s) => {
    const stageNodes = bucket.stageNodes;
    const fromOrder = stageNodes[0]?.order ?? (s + 1);
    const toOrder = stageNodes[stageNodes.length - 1]?.order ?? stageNodes.length;

    // Normalize completed nodes to 100% when progress was omitted
    const totalProgress = stageNodes.reduce(
      (acc, n) => acc + (n.status === 'completed' ? 100 : (Number(n.progress) || 0)),
      0
    );
    const avgProgress = stageNodes.length ? Math.round(totalProgress / stageNodes.length) : 0;
    const allCompleted = stageNodes.length > 0 && stageNodes.every(n => n.status === 'completed');
    const anyInProgress = stageNodes.some(n => n.status === 'in_progress' || (n.progress > 0 && n.progress < 100));

    let status = 'pending';
    if (allCompleted) status = 'completed';
    else if (anyInProgress || avgProgress > 0) status = 'in_progress';

    const targetStageIndex = hasExplicitStages ? bucket.stageIndex : s + 1;
    const existingStage = (existingStages || []).find(st => st.stageIndex === targetStageIndex);
    const existingSubjectMap = new Map(
      (existingStage?.subjects || []).map(sub => [String(sub.name || '').toLowerCase(), sub])
    );

    // Extract subjects, syllabus topics, and study resources
    const subjectsMap = {};
    stageNodes.forEach(node => {
      const explicitSub = String(node?.metadata?.subject || '').trim();
      const titleWords = String(node.title || '').split(/[:\-\(\)]/)[0].trim();
      const subjectName = explicitSub || titleWords || 'Core Curriculum';
      if (!subjectsMap[subjectName]) {
        subjectsMap[subjectName] = { topics: new Set(), resources: new Map() };
      }
      if (Array.isArray(node?.metadata?.topics) && node.metadata.topics.length > 0) {
        node.metadata.topics.map(t => String(t).trim()).filter(Boolean).forEach(top => {
          subjectsMap[subjectName].topics.add(top);
        });
      } else if (node.description) {
        node.description.split(/[,.]/).map(t => t.trim()).filter(Boolean).slice(0, 3).forEach(top => {
          subjectsMap[subjectName].topics.add(top);
        });
      }
      if (Array.isArray(node.resources)) {
        node.resources.forEach((resItem) => {
          if (resItem?.title) {
            const key = `${resItem.title}|${resItem.url || ''}`;
            if (!subjectsMap[subjectName].resources.has(key)) {
              subjectsMap[subjectName].resources.set(key, {
                title: resItem.title,
                url: resItem.url || '',
                type: resItem.type || 'free',
              });
            }
          }
        });
      }
    });

    const subjects = Object.entries(subjectsMap).map(([name, info]) => {
      const prev = existingSubjectMap.get(name.toLowerCase());
      const nodeRes = Array.from(info.resources.values());
      return {
        name,
        topics: Array.from(info.topics).slice(0, 5),
        resources: nodeRes.length > 0 ? nodeRes : (prev?.resources || []),
        linkedLmsCourseIds: prev?.linkedLmsCourseIds || [],
        linkedQuizIds: prev?.linkedQuizIds || [],
        recommendedTeacherProfileIds: prev?.recommendedTeacherProfileIds || [],
      };
    });

    stages.push({
      stageIndex: targetStageIndex,
      title: bucket.explicitTitle || stageTitles[s] || `Stage ${targetStageIndex}: Execution & Mastery`,
      nodeOrderRange: { from: fromOrder, to: toOrder },
      estimatedDurationMonths: stageNodes.length * 1.5,
      status,
      progress: avgProgress,
      subjects,
      learningObjectives: stageNodes.map(n => n.title),
      requiredSkills: stageNodes.map(n => n.category),
    });
  });

  return stages;
}

// ═══ generateDefaultStudyTimetable ═══
export function generateDefaultStudyTimetable(dailyStudyHours = 2, preferredLanguage = 'en', stageSubjects = []) {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const parsedHours = Number(dailyStudyHours);
  const clampedHours = Number.isFinite(parsedHours) ? Math.min(12, Math.max(1, parsedHours)) : 2;
  const totalMinutes = Math.round(clampedHours * 60);

  const slotTemplates = [
    { timeLabel: '06:00 - 07:30 AM', activityType: 'theory', defaultSubject: 'Core Subject Learning' },
    { timeLabel: '04:00 - 05:30 PM', activityType: 'practice', defaultSubject: 'Practice & Problem Solving' },
    { timeLabel: '06:00 - 07:30 PM', activityType: 'revision', defaultSubject: 'Concept Revision' },
    { timeLabel: '08:00 - 09:30 PM', activityType: 'quiz', defaultSubject: 'Mock Quizzes & Review' },
  ];

  const subjectNames = Array.isArray(stageSubjects) && stageSubjects.length > 0
    ? stageSubjects.map(s => (typeof s === 'string' ? s : s?.name)).filter(Boolean)
    : [];

  return days.map((day, dayIdx) => {
    let remaining = totalMinutes;
    const slots = [];
    let slotIdx = 0;

    while (remaining > 0 && slotIdx < slotTemplates.length) {
      const durationMin = slotIdx === slotTemplates.length - 1 ? remaining : Math.min(90, remaining);
      const tpl = slotTemplates[slotIdx];
      const subject = subjectNames.length > 0
        ? subjectNames[(dayIdx + slotIdx) % subjectNames.length]
        : tpl.defaultSubject;

      slots.push({
        timeLabel: tpl.timeLabel,
        subject,
        activityType: day === 'Sunday' && slotIdx === 0 ? 'revision' : tpl.activityType,
        durationMin,
      });

      remaining -= durationMin;
      slotIdx++;
    }

    return { day, slots };
  });
}

function normalizeTargetExams(raw) {
  const strip = (s) => String(s).replace(/<[^>]+>/g, '').trim();
  if (Array.isArray(raw)) {
    return raw.map(strip).filter(Boolean).slice(0, 20);
  }
  if (typeof raw === 'string') {
    return raw.split(',').map(strip).filter(Boolean).slice(0, 20);
  }
  return [];
}

const VALID_WIZARD_LANGS = new Set(['en', 'hi']);
const VALID_LEARNING_MODES = new Set(['online', 'offline', 'hybrid']);
const VALID_DEVICES = new Set(['smartphone_only', 'laptop_pc', 'tablet', 'shared_device']);

function normalizeFocusSubjectsInput(raw) {
  const strip = (s) => String(s || '').replace(/<[^>]+>/g, '').trim();
  if (Array.isArray(raw)) {
    return raw.map((s) => canonicalizeSubjectName(strip(s))).filter(Boolean).slice(0, 12);
  }
  if (typeof raw === 'string') {
    return raw.split(',').map((s) => canonicalizeSubjectName(strip(s))).filter(Boolean).slice(0, 12);
  }
  return [];
}

export async function buildWizardRoadmapData(userId, rawBody = {}, { fallbackGoal = '' } = {}) {
  const {
    desiredCareer,
    desiredCourse,
    educationLevel: rawEducationLevel,
    stream: rawStream,
    focusSubjects: rawFocusSubjects,
    targetExams: rawTargetExams,
    district,
    state,
    willingToRelocate,
    budgetInr,
    dailyStudyHours,
    preferredLanguage,
    learningMode,
    deviceAvailability,
  } = rawBody;

  if (desiredCareer !== undefined && desiredCareer !== null && typeof desiredCareer !== 'string') {
    throw new AppError('desiredCareer must be a string', 400);
  }
  if (desiredCourse !== undefined && desiredCourse !== null && typeof desiredCourse !== 'string') {
    throw new AppError('desiredCourse must be a string', 400);
  }

  const profile = await StudentProfile.findOne({ user: userId });

  const cleanCareer = typeof desiredCareer === 'string' ? desiredCareer.trim() : '';
  const cleanCourse = typeof desiredCourse === 'string' ? desiredCourse.trim() : '';
  const cleanProfileDream = typeof profile?.careerGoals?.dreamJob === 'string' ? profile.careerGoals.dreamJob.trim() : '';
  const cleanFallback = typeof fallbackGoal === 'string' ? fallbackGoal.trim() : '';
  const targetExams = normalizeTargetExams(rawTargetExams);

  const resolvedEduRaw =
    (typeof rawEducationLevel === 'string' && rawEducationLevel.trim()) ||
    profile?.educationLevel ||
    '';
  const schoolLevel = normalizeSchoolLevel(resolvedEduRaw);
  const resolvedStream =
    (typeof rawStream === 'string' && rawStream.trim()) ||
    profile?.stream ||
    profile?.twelfthMarks?.stream ||
    '';
  const focusSubjects = normalizeFocusSubjectsInput(rawFocusSubjects);

  const bodyHasFocus = focusSubjects.length > 0;
  const bodyHasStream = typeof rawStream === 'string' && rawStream.trim().length > 0;
  const bodyHasExams = targetExams.length > 0;

  let derivedSchoolGoal = '';
  if (!cleanCareer && !cleanCourse && SCHOOL_EDUCATION_LEVELS.has(schoolLevel) && (bodyHasFocus || bodyHasStream || bodyHasExams)) {
    if (bodyHasFocus) {
      derivedSchoolGoal = `Class ${schoolLevel.replace('th', '')} (${focusSubjects.slice(0, 3).join(', ')})`;
    } else if (bodyHasStream) {
      derivedSchoolGoal = `Class ${schoolLevel.replace('th', '')} ${resolvedStream}`;
    } else if (bodyHasExams) {
      derivedSchoolGoal = `Class ${schoolLevel.replace('th', '')} (${targetExams[0]})`;
    }
  }

  const goal = cleanCareer || cleanCourse || cleanProfileDream || derivedSchoolGoal || cleanFallback;

  if (!goal) {
    throw new AppError('Please provide your desired career or course goal to generate a roadmap.', 400);
  }

  const resolvedLang = preferredLanguage || profile?.preferredLanguage || 'en';
  if (!VALID_WIZARD_LANGS.has(resolvedLang)) {
    throw new AppError('preferredLanguage must be en or hi', 400);
  }

  const resolvedMode = learningMode || profile?.learningModePreference || 'hybrid';
  if (!VALID_LEARNING_MODES.has(resolvedMode)) {
    throw new AppError('learningMode must be online, offline, or hybrid', 400);
  }

  const resolvedDevice = deviceAvailability || profile?.deviceAvailability || 'smartphone_only';
  if (!VALID_DEVICES.has(resolvedDevice)) {
    throw new AppError('deviceAvailability must be smartphone_only, laptop_pc, tablet, or shared_device', 400);
  }

  let clampedHours = profile?.studyHoursPerDay || 2;
  if (dailyStudyHours !== undefined && dailyStudyHours !== null && dailyStudyHours !== '') {
    const parsedHours = Number(dailyStudyHours);
    if (!Number.isFinite(parsedHours) || parsedHours < 1 || parsedHours > 16) {
      throw new AppError('dailyStudyHours must be a number between 1 and 16', 400);
    }
    clampedHours = parsedHours;
  }

  const budgetProvided = budgetInr !== undefined && budgetInr !== null && budgetInr !== '';
  let clampedBudget = null;
  if (budgetProvided) {
    const parsedBudget = Number(budgetInr);
    if (!Number.isFinite(parsedBudget) || parsedBudget < 0) {
      throw new AppError('budgetInr must be a non-negative number', 400);
    }
    clampedBudget = parsedBudget;
  }

  const educationLevel = schoolLevel || resolvedEduRaw || 'not_specified';

  const careerDoc = await Career.findOne({
    $or: [
      { title: new RegExp(`^${escapeRegex(goal)}$`, 'i') },
      { slug: goal.toLowerCase().replace(/[^a-z0-9]+/g, '-') },
    ],
  });

  let nodes = [];
  const slug = careerDoc?.slug || goal.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  if (SCHOOL_EDUCATION_LEVELS.has(schoolLevel)) {
    const schoolBuilt = buildSchoolClassRoadmapNodes({
      classLevel: schoolLevel,
      stream: resolvedStream,
      focusSubjects,
      goal: cleanCareer || cleanCourse || cleanProfileDream || cleanFallback,
      targetExams,
      interests: profile?.interests || [],
      budgetInr: clampedBudget,
    });
    nodes = schoolBuilt.nodes;
  } else if (CAREER_ROADMAPS[slug]) {
    nodes = CAREER_ROADMAPS[slug](profile || {});
  } else {
    const guide = matchGoalGuide(`${goal} ${targetExams.join(' ')}`);
    const primarySubjects = (guide?.mandatory?.length ? guide.mandatory : guide?.suggested?.slice(0, 2) || [])
      .map(canonicalizeSubjectName)
      .filter(Boolean);

    if (primarySubjects.length > 0) {
      primarySubjects.forEach((subName, idx) => {
        nodes.push({
          title: `${subName}: Core Concept Mastery for ${goal}`,
          description: `Build strong conceptual clarity and syllabus depth in ${subName} required for ${goal}${targetExams.length ? ` (${targetExams.join(', ')})` : ''}.`,
          type: 'education',
          category: 'learning',
          difficulty: 'medium',
          estimatedDuration: '3 months',
          resources: [{ title: 'NCERT / Official Reference Syllabus', url: 'https://ncert.nic.in', type: 'free' }],
          tips: `Practice structured questions and concept notes in ${subName} every week.`,
          whyThis: guide?.note || `Core domain foundation for ${goal}.`,
          metadata: { subject: subName, stageIndex: 1, stageTitle: `Core Subject Foundations for ${goal}` },
          order: idx + 1,
        });
      });
      nodes.push({
        title: `${primarySubjects[0]}: Mock Tests & Exam Practice (${targetExams.join(', ') || goal})`,
        description: `Solve previous year papers and timed practice sets tailored to ${goal}.`,
        type: 'practice',
        category: 'practice',
        difficulty: 'hard',
        estimatedDuration: '2 months',
        resources: [{ title: 'NTA / Previous Year Papers', url: 'https://nta.ac.in', type: 'free' }],
        tips: 'Analyze every mock test error within 24 hours of completing it.',
        whyThis: 'Time management and accuracy under pressure are key.',
        metadata: { subject: primarySubjects[0], stageIndex: 2, stageTitle: `Practice, Mock Tests & Readiness` },
        order: primarySubjects.length + 1,
      });
      nodes.push({
        title: `${goal}: Entrance Applications & Readiness`,
        description: `Track application deadlines, required eligibility criteria, and final revision cycles.`,
        type: 'application',
        category: 'milestone',
        difficulty: 'medium',
        estimatedDuration: '1 month',
        resources: [{ title: 'National Career Service Portal', url: 'https://www.ncs.gov.in', type: 'free' }],
        tips: 'Keep all required certificates and identification documents organized.',
        whyThis: 'Smooth transition to desired course or career stage.',
        metadata: { subject: primarySubjects[0], stageIndex: 3, stageTitle: `Final Applications & Transition` },
        order: primarySubjects.length + 2,
      });
    } else {
      const baseSubject = canonicalizeSubjectName(focusSubjects[0] || goal);
      nodes = [
        {
          title: `${baseSubject}: Core Foundations & Syllabus`,
          description: `Focus on fundamental concepts for ${goal}${educationLevel !== 'not_specified' ? ` at ${educationLevel} level` : ''}.`,
          type: 'education', category: 'learning', difficulty: 'medium', estimatedDuration: '3 months',
          resources: [{ title: 'Official Curriculum / NCERT', url: 'https://ncert.nic.in', type: 'free' }],
          tips: 'Build strong conceptual clarity before moving to complex topics.',
          whyThis: 'Essential prerequisite for competitive and academic success.',
          metadata: { subject: baseSubject, stageIndex: 1, stageTitle: `Core Foundations for ${goal}` },
          order: 1,
        },
        {
          title: `${baseSubject}: Practice Exercises & Chapter Revision`,
          description: `Cover key chapters and practice problems for ${targetExams.join(', ') || goal}.`,
          type: 'skill', category: 'practice', difficulty: 'medium', estimatedDuration: '3 months',
          resources: [{ title: 'DIKSHA / Practice Modules', url: 'https://diksha.gov.in', type: 'free' }],
          tips: 'Dedicate daily time to structured problem-solving and revision notes.',
          whyThis: 'Consistent practice builds speed and conceptual retention.',
          metadata: { subject: baseSubject, stageIndex: 2, stageTitle: `Applied Practice & Mock Evaluation` },
          order: 2,
        },
        {
          title: `${baseSubject}: Timed Mock Tests & Final Review`,
          description: `Solve previous question papers and identify weak areas before final assessments.`,
          type: 'practice', category: 'practice', difficulty: 'hard', estimatedDuration: '2 months',
          resources: [{ title: 'National Testing Agency (NTA)', url: 'https://nta.ac.in', type: 'free' }],
          tips: 'Review every test mistake and revise formula/concept summaries.',
          whyThis: 'Time management and accuracy under exam conditions are key.',
          metadata: { subject: baseSubject, stageIndex: 2, stageTitle: `Applied Practice & Mock Evaluation` },
          order: 3,
        },
        {
          title: `Applications, Eligibility Check & Next Transition`,
          description: `Track application deadlines and prepare verified eligibility documents.`,
          type: 'application', category: 'milestone', difficulty: 'medium', estimatedDuration: '1 month',
          resources: [{ title: 'National Career Service', url: 'https://www.ncs.gov.in', type: 'free' }],
          tips: 'Verify eligibility requirements on official portals in advance.',
          whyThis: 'Smooth transition to desired enrollment or career milestone.',
          metadata: { subject: baseSubject, stageIndex: 3, stageTitle: `Final Applications & Transition` },
          order: 4,
        },
      ];
    }
  }

  const stages = computeStagesFromNodes(nodes);
  const currentStageSubjects = stages[0]?.subjects?.length ? stages[0].subjects : stages.flatMap(st => st.subjects || []);
  const studyTimetable = generateDefaultStudyTimetable(clampedHours, resolvedLang, currentStageSubjects);

  const planAlternatives = {
    planA: {
      title: `Primary Path: Top Tier Institutes via ${targetExams[0] || (SCHOOL_EDUCATION_LEVELS.has(schoolLevel) ? `Class ${schoolLevel.replace('th', '')} Board & Foundation` : 'Standard Entrance')}`,
      summary: `Full focus on primary syllabus and exams with top performance target.`,
      whyRecommended: `Matches your primary goal (${goal}) with ${clampedHours} hrs/day study commitment.`,
      eligibilityStatus: 'estimated',
      estimatedCostInr: clampedBudget,
      timelineMonths: 12,
    },
    planB: {
      title: `Alternative Path: State Universities & Central Colleges`,
      summary: `Strong second-option colleges with lower cutoffs and affordable fees.`,
      whyRecommended: `Provides balanced backup admission options in ${state ? state : 'state/central institutions'} without losing academic momentum.`,
      eligibilityStatus: 'estimated',
      estimatedCostInr: clampedBudget !== null ? Math.round(clampedBudget * 0.6) : null,
      timelineMonths: 12,
    },
    planC: {
      title: `Backup / Vocational Fast-Track`,
      summary: `Direct admission or diploma route with practical certifications.`,
      whyRecommended: `Low-risk practical fallback focused on employable skills and faster entry.`,
      eligibilityStatus: 'estimated',
      estimatedCostInr: clampedBudget !== null ? Math.round(clampedBudget * 0.4) : null,
      timelineMonths: 6,
    },
  };

  return {
    goal,
    educationLevel,
    career: careerDoc?._id || null,
    title: cleanCareer || cleanCourse || cleanProfileDream ? `Path to ${goal}` : `${goal} Study Roadmap`,
    description: `Comprehensive roadmap for ${goal}${educationLevel !== 'not_specified' ? ` tailored to ${educationLevel} student` : ''}. (Estimate — not a guarantee)`,
    nodes,
    userProfile: {
      educationLevel: schoolLevel || profile?.educationLevel || '',
      skills: profile?.skills?.map(s => s.name) || [],
      interests: profile?.interests || [],
      budget: profile?.budget || '',
    },
    goalInput: {
      desiredCareer: cleanCareer || undefined,
      desiredCourse: cleanCourse || undefined,
      educationLevel: schoolLevel || (typeof rawEducationLevel === 'string' && rawEducationLevel.trim() ? rawEducationLevel.trim() : undefined),
      stream: resolvedStream || undefined,
      focusSubjects: focusSubjects.length > 0 ? focusSubjects : undefined,
      targetExams,
      district: typeof district === 'string' ? district.trim() : undefined,
      state: typeof state === 'string' ? state.trim() : undefined,
      willingToRelocate: willingToRelocate !== undefined ? Boolean(willingToRelocate) : undefined,
      budgetInr: clampedBudget ?? undefined,
      dailyStudyHours: clampedHours,
      preferredLanguage: resolvedLang,
      learningMode: resolvedMode,
      deviceAvailability: resolvedDevice,
    },
    planAlternatives,
    stages,
    studyTimetable,
    isEstimateDisclaimerShown: true,
    disclaimer: 'Estimate only — not a guarantee of admission, rank, or employment.',
  };
}

// ═══ generateFromWizard (System 10 Enhanced Roadmap Wizard) ═══
// POST /roadmap/wizard
export const generateFromWizard = async (req, res, next) => {
  try {
    const payload = await buildWizardRoadmapData(req.user._id, req.body);
    const milestones = [
      { percent: 25, reached: false },
      { percent: 50, reached: false },
      { percent: 75, reached: false },
      { percent: 100, reached: false },
    ];

    const roadmap = await Roadmap.findOneAndUpdate(
      { student: req.user._id },
      {
        $set: {
          student: req.user._id,
          career: payload.career,
          title: payload.title,
          description: payload.description,
          nodes: payload.nodes,
          milestones,
          overallProgress: 0,
          userProfile: payload.userProfile,
          goalInput: payload.goalInput,
          planAlternatives: payload.planAlternatives,
          stages: payload.stages,
          studyTimetable: payload.studyTimetable,
          isEstimateDisclaimerShown: payload.isEstimateDisclaimerShown,
          disclaimer: payload.disclaimer,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    logActivity(req.user._id, 'Generated roadmap from wizard', 'roadmap', {
      goal: payload.goal,
      educationLevel: payload.educationLevel,
      stages: payload.stages.length,
      nodes: payload.nodes.length,
    });

    res.status(201).json({ success: true, message: 'Roadmap generated successfully via Wizard', data: { roadmap } });
  } catch (error) { next(error); }
};

// ═══ regenerateRoadmap (Non-destructive: preserves completed node progress & milestones) ═══
// POST /roadmap/regenerate
export const regenerateRoadmap = async (req, res, next) => {
  try {
    const existing = await Roadmap.findOne({ student: req.user._id });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'No existing roadmap found to regenerate' });
    }

    const prevGoalInput = existing.goalInput
      ? (existing.goalInput.toObject ? existing.goalInput.toObject() : existing.goalInput)
      : {};
    const mergedBody = { ...prevGoalInput, ...(req.body || {}) };
    const fallbackGoal = String(existing.title || '').replace(/^Path to\s+/i, '').trim();
    const payload = await buildWizardRoadmapData(req.user._id, mergedBody, { fallbackGoal });

    // Preserve completed / in_progress status & progress for matching nodes
    const existingNodeMap = new Map(
      (existing.nodes || []).map(n => [String(n.title || '').trim().toLowerCase(), n])
    );

    const mergedNodes = payload.nodes.map(n => {
      const prev = existingNodeMap.get(String(n.title || '').trim().toLowerCase());
      if (prev && (prev.status === 'completed' || prev.status === 'in_progress' || prev.progress > 0)) {
        return {
          ...n,
          status: prev.status,
          progress: prev.status === 'completed' ? 100 : (prev.progress || 0),
        };
      }
      return n;
    });

    const completedCount = mergedNodes.filter(n => n.status === 'completed').length;
    const overallProgress = mergedNodes.length ? Math.round((completedCount / mergedNodes.length) * 100) : 0;

    // Preserve reached milestones & update any newly reached ones
    const baseMilestones = existing.milestones && existing.milestones.length > 0
      ? existing.milestones.map(m => (m.toObject ? m.toObject() : { ...m }))
      : [
          { percent: 25, reached: false },
          { percent: 50, reached: false },
          { percent: 75, reached: false },
          { percent: 100, reached: false },
        ];

    baseMilestones.forEach(m => {
      if (!m.reached && overallProgress >= m.percent) {
        m.reached = true;
        m.reachedAt = new Date();
      }
    });

    existing.career = payload.career;
    existing.title = payload.title;
    existing.description = payload.description;
    existing.nodes = mergedNodes;
    existing.milestones = baseMilestones;
    existing.overallProgress = overallProgress;
    existing.userProfile = payload.userProfile;
    existing.goalInput = payload.goalInput;
    existing.planAlternatives = payload.planAlternatives;
    existing.stages = computeStagesFromNodes(mergedNodes, existing.stages);
    existing.studyTimetable = payload.studyTimetable;
    existing.isEstimateDisclaimerShown = payload.isEstimateDisclaimerShown;
    existing.disclaimer = payload.disclaimer;

    await existing.save();

    logActivity(req.user._id, 'Regenerated roadmap (progress preserved)', 'roadmap', {
      goal: payload.goal,
      overallProgress,
      nodes: mergedNodes.length,
    });

    res.status(200).json({ success: true, message: 'Roadmap regenerated with progress preserved', data: { roadmap: existing } });
  } catch (error) { next(error); }
};

