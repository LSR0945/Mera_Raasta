import { matchGoalGuide } from './goalSubjects.js';

export const SCHOOL_EDUCATION_LEVELS = new Set(['9th', '10th', '11th', '12th']);

export function normalizeSchoolLevel(val) {
  const raw = String(val || '').trim().toLowerCase();
  if (!raw) return '';
  if (raw === '9th' || raw === '9' || raw === 'class 9' || raw === 'class ix') return '9th';
  if (raw === '10th' || raw === '10' || raw === 'class 10' || raw === 'class x') return '10th';
  if (raw === '11th' || raw === '11' || raw === 'class 11' || raw === 'class xi') return '11th';
  if (raw === '12th' || raw === '12' || raw === 'class 12' || raw === 'class xii') return '12th';
  return '';
}

const SUBJECT_ALIAS_MAP = new Map([
  ['math', 'Mathematics'],
  ['maths', 'Mathematics'],
  ['mathematics', 'Mathematics'],
  ['sci', 'Science'],
  ['science', 'Science'],
  ['phy', 'Physics'],
  ['physics', 'Physics'],
  ['chem', 'Chemistry'],
  ['chemistry', 'Chemistry'],
  ['bio', 'Biology'],
  ['biology', 'Biology'],
  ['eng', 'English'],
  ['english', 'English'],
  ['english literature', 'English'],
  ['sst', 'Social Science'],
  ['social science', 'Social Science'],
  ['social studies', 'Social Science'],
  ['cs', 'Computer Science'],
  ['computer', 'Computer Science'],
  ['computer science', 'Computer Science'],
  ['informatics practices', 'Computer Science'],
  ['coding', 'Computer Science'],
  ['programming', 'Computer Science'],
  ['acc', 'Accountancy'],
  ['accounts', 'Accountancy'],
  ['accountancy', 'Accountancy'],
  ['bst', 'Business Studies'],
  ['business studies', 'Business Studies'],
  ['eco', 'Economics'],
  ['economics', 'Economics'],
  ['hist', 'History'],
  ['history', 'History'],
  ['pol sci', 'Political Science'],
  ['political science', 'Political Science'],
  ['civics', 'Political Science'],
  ['geo', 'Geography'],
  ['geography', 'Geography'],
  ['hindi', 'Hindi'],
  ['sanskrit', 'Sanskrit'],
  ['psychology', 'Psychology'],
  ['statistics', 'Statistics'],
]);

function toTitleCase(str) {
  return String(str || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

export function canonicalizeSubjectName(raw) {
  const cleaned = String(raw || '')
    .replace(/<[^>]+>/g, '')
    .trim();
  if (!cleaned) return '';
  const alias = SUBJECT_ALIAS_MAP.get(cleaned.toLowerCase());
  if (alias) return alias;
  return toTitleCase(cleaned);
}

export function normalizeSubjectKey(raw) {
  return canonicalizeSubjectName(raw).toLowerCase();
}

const DISTINCT_SCIENCE_SUBJECTS = new Set([
  'science',
  'social science',
  'computer science',
  'political science',
  'environmental science',
  'data science',
  'forensic science',
  'library science',
]);

export function subjectsMatch(a, b) {
  const ka = normalizeSubjectKey(a);
  const kb = normalizeSubjectKey(b);
  if (!ka || !kb) return false;
  if (ka === kb) return true;
  if (DISTINCT_SCIENCE_SUBJECTS.has(ka) && DISTINCT_SCIENCE_SUBJECTS.has(kb)) {
    return false;
  }
  const shorter = ka.length <= kb.length ? ka : kb;
  if (shorter === 'science') return false;
  return ka.includes(kb) || kb.includes(ka);
}

/**
 * Class 9–12 NCERT-aligned syllabus topics and study material catalog.
 */
export const SCHOOL_CURRICULUM_CATALOG = {
  Mathematics: {
    '9th': {
      topics: [
        'Number Systems & Polynomials',
        'Coordinate Geometry & Linear Equations',
        'Lines, Angles, Triangles & Circles',
        'Surface Areas, Volumes & Heron Formula',
        'Statistics & Graphical Representation',
      ],
      tips: 'Solve every NCERT Exercise and Exemplar problem sequentially; maintain a formula sheet per chapter.',
      resources: [
        { title: 'NCERT Class 9 Mathematics Textbook', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'Khan Academy Class 9 Math (India)', url: 'https://www.khanacademy.org/math/in-in-grade-9-ncert', type: 'free' },
        { title: 'DIKSHA Class 9 Math Modules', url: 'https://diksha.gov.in', type: 'free' },
      ],
    },
    '10th': {
      topics: [
        'Real Numbers, Polynomials & Quadratic Equations',
        'Pair of Linear Equations & Arithmetic Progressions',
        'Triangles, Circles & Coordinate Geometry',
        'Introduction to Trigonometry & Heights/Distances',
        'Surface Areas, Volumes, Statistics & Probability',
      ],
      tips: 'Master Trigonometry identities and Quadratic word problems early; practice CBSE sample papers under 3-hour timing.',
      resources: [
        { title: 'NCERT Class 10 Mathematics Textbook', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'Khan Academy Class 10 Math (India)', url: 'https://www.khanacademy.org/math/in-in-grade-10-ncert', type: 'free' },
        { title: 'CBSE Academic Sample Papers (Class 10)', url: 'https://cbseacademic.nic.in/SQP_CLASSX_2024-25.html', type: 'free' },
      ],
    },
    '11th': {
      topics: [
        'Sets, Relations, Functions & Trigonometric Functions',
        'Complex Numbers, Quadratic Equations & Linear Inequalities',
        'Permutations, Combinations & Binomial Theorem',
        'Sequences, Straight Lines & Conic Sections',
        'Limits, Derivatives, Statistics & Probability',
      ],
      tips: 'Focus deeply on Trigonometry and Coordinate Geometry — both carry high weightage in Class 12 and JEE.',
      resources: [
        { title: 'NCERT Class 11 Mathematics Part I & II', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'Khan Academy Class 11 Math (India)', url: 'https://www.khanacademy.org/math/in-in-grade-11-ncert', type: 'free' },
        { title: 'SWAYAM / NCERT Exemplar Solutions', url: 'https://swayam.gov.in', type: 'free' },
      ],
    },
    '12th': {
      topics: [
        'Relations, Functions & Inverse Trigonometry',
        'Matrices, Determinants & Linear Programming',
        'Continuity, Differentiability & Applications of Derivatives',
        'Integrals, Differential Equations & Area Under Curves',
        'Vectors, 3D Geometry & Conditional Probability',
      ],
      tips: 'Dedicate 40% of math study time to Calculus (Differentiation + Integration) and solve previous 10 years board/JEE papers.',
      resources: [
        { title: 'NCERT Class 12 Mathematics Part I & II', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'Khan Academy Class 12 Math (India)', url: 'https://www.khanacademy.org/math/in-in-grade-12-ncert', type: 'free' },
        { title: 'CBSE Class 12 Sample Question Papers', url: 'https://cbseacademic.nic.in', type: 'free' },
      ],
    },
  },
  Science: {
    '9th': {
      topics: [
        'Matter in Our Surroundings, Atoms & Structure of Atom',
        'The Fundamental Unit of Life & Tissues',
        'Motion, Force & Laws of Motion',
        'Gravitation, Work, Energy & Sound',
        'Improvement in Food Resources',
      ],
      tips: 'Practice numericals on Motion and Gravitation alongside neat labelled Biology cell diagrams.',
      resources: [
        { title: 'NCERT Class 9 Science Textbook', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'DIKSHA Class 9 Science Interactive', url: 'https://diksha.gov.in', type: 'free' },
        { title: 'OLabs Virtual Science Experiments', url: 'https://www.olabs.edu.in', type: 'free' },
      ],
    },
    '10th': {
      topics: [
        'Chemical Reactions, Acids, Bases & Salts',
        'Metals, Non-Metals & Carbon and its Compounds',
        'Life Processes, Control, Coordination & Heredity',
        'Light (Reflection & Refraction) & Human Eye',
        'Electricity, Magnetic Effects & Our Environment',
      ],
      tips: 'Balance chemical equations daily, draw ray diagrams with sign conventions, and revise Life Processes flowcharts weekly.',
      resources: [
        { title: 'NCERT Class 10 Science Textbook', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'OLabs CBSE Virtual Labs', url: 'https://www.olabs.edu.in', type: 'free' },
        { title: 'DIKSHA Class 10 Science Modules', url: 'https://diksha.gov.in', type: 'free' },
      ],
    },
  },
  Physics: {
    '9th': {
      topics: ['Motion & Equations of Motion', 'Force & Newton Laws', 'Gravitation & Floatation', 'Work, Energy & Sound Waves'],
      tips: 'Draw free-body diagrams and verify SI units in every numerical.',
      resources: [
        { title: 'NCERT Class 9 Science (Physics Units)', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'PhET Interactive Physics Simulations', url: 'https://phet.colorado.edu', type: 'free' },
      ],
    },
    '10th': {
      topics: ['Light: Reflection & Refraction', 'Human Eye & Colourful World', 'Electricity & Ohms Law', 'Magnetic Effects of Current'],
      tips: 'Practice lens/mirror formula numericals and series-parallel circuit calculations daily.',
      resources: [
        { title: 'NCERT Class 10 Science (Physics Units)', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'PhET Circuit & Optics Simulations', url: 'https://phet.colorado.edu', type: 'free' },
      ],
    },
    '11th': {
      topics: [
        'Units, Measurements & Motion in Straight Line / Plane',
        'Laws of Motion, Work, Energy & Power',
        'System of Particles, Rotational Motion & Gravitation',
        'Thermal Properties, Thermodynamics & Kinetic Theory',
        'Oscillations (SHM) & Mechanical Waves',
      ],
      tips: 'Master vectors and calculus basics early; Rotational Mechanics and Thermodynamics require conceptual FBD practice.',
      resources: [
        { title: 'NCERT Class 11 Physics Part I & II', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'Khan Academy Class 11 Physics (India)', url: 'https://www.khanacademy.org/science/in-in-class11th-physics', type: 'free' },
        { title: 'SWAYAM / NPTEL School Physics', url: 'https://swayam.gov.in', type: 'free' },
      ],
    },
    '12th': {
      topics: [
        'Electric Charges, Fields, Potential & Capacitance',
        'Current Electricity, Moving Charges & Magnetism',
        'Electromagnetic Induction, AC & EM Waves',
        'Ray Optics, Wave Optics & Dual Nature of Radiation',
        'Atoms, Nuclei & Semiconductor Electronics',
      ],
      tips: 'Practice derivations thoroughly for Boards and solve timed MCQs on Electrostatics, Optics & Modern Physics.',
      resources: [
        { title: 'NCERT Class 12 Physics Part I & II', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'Khan Academy Class 12 Physics (India)', url: 'https://www.khanacademy.org/science/in-in-class-12th-physics-india', type: 'free' },
        { title: 'CBSE Class 12 Physics Sample Papers', url: 'https://cbseacademic.nic.in', type: 'free' },
      ],
    },
  },
  Chemistry: {
    '9th': {
      topics: ['Matter in Our Surroundings', 'Is Matter Around Us Pure', 'Atoms & Molecules', 'Structure of the Atom'],
      tips: 'Memorize atomic numbers 1–20, valencies, and mole concept formulas.',
      resources: [{ title: 'NCERT Class 9 Chemistry Units', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
    '10th': {
      topics: ['Chemical Reactions & Equations', 'Acids, Bases & Salts', 'Metals & Non-Metals', 'Carbon & Its Compounds'],
      tips: 'Write IUPAC names and functional group reactions neatly on revision cards.',
      resources: [{ title: 'NCERT Class 10 Chemistry Units', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
    '11th': {
      topics: [
        'Mole Concept & Structure of Atom',
        'Classification of Elements & Chemical Bonding',
        'Chemical Thermodynamics & Equilibrium',
        'Redox Reactions & General Organic Chemistry (GOC)',
        'Hydrocarbons (Alkanes, Alkenes, Alkynes & Benzene)',
      ],
      tips: 'Chemical Bonding and GOC form the backbone of all Class 12 Organic & Inorganic Chemistry.',
      resources: [
        { title: 'NCERT Class 11 Chemistry Part I & II', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'Khan Academy Class 11 Chemistry (India)', url: 'https://www.khanacademy.org/science/in-in-class-11-chemistry-india', type: 'free' },
        { title: 'DIKSHA Chemistry Concepts', url: 'https://diksha.gov.in', type: 'free' },
      ],
    },
    '12th': {
      topics: [
        'Solutions, Electrochemistry & Chemical Kinetics',
        'd & f-Block Elements & Coordination Compounds',
        'Haloalkanes, Haloarenes, Alcohols, Phenols & Ethers',
        'Aldehydes, Ketones, Carboxylic Acids & Amines',
        'Biomolecules',
      ],
      tips: 'Create a single notebook of all named Organic reactions, reagents, and Inorganic NCERT exceptions.',
      resources: [
        { title: 'NCERT Class 12 Chemistry Part I & II', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'Khan Academy Class 12 Chemistry (India)', url: 'https://www.khanacademy.org/science/in-in-class-12-chemistry-india', type: 'free' },
        { title: 'CBSE Class 12 Chemistry Resources', url: 'https://cbseacademic.nic.in', type: 'free' },
      ],
    },
  },
  Biology: {
    '9th': {
      topics: ['Fundamental Unit of Life (Cell)', 'Plant & Animal Tissues', 'Improvement in Food Resources'],
      tips: 'Draw cell organelles and tissue diagrams from NCERT by hand to retain functions.',
      resources: [{ title: 'NCERT Class 9 Biology Units', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
    '10th': {
      topics: ['Life Processes (Nutrition, Respiration, Transport, Excretion)', 'Control & Coordination', 'Reproduction', 'Heredity & Environment'],
      tips: 'Revise human digestive/circulatory pathways and Mendelian ratios repeatedly.',
      resources: [{ title: 'NCERT Class 10 Biology Units', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
    '11th': {
      topics: [
        'Biological Classification, Plant & Animal Kingdom',
        'Morphology, Anatomy & Cell: The Unit of Life',
        'Biomolecules, Cell Cycle & Cell Division',
        'Plant Physiology (Photosynthesis, Respiration & Growth)',
        'Human Physiology (Breathing, Circulation, Excretion, Neural & Endocrine)',
      ],
      tips: 'Read every NCERT line, table, and diagram caption — 90%+ NEET questions map directly to NCERT text.',
      resources: [
        { title: 'NCERT Class 11 Biology Textbook', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'Khan Academy Class 11 Biology (India)', url: 'https://www.khanacademy.org/science/in-in-class-11-biology-india', type: 'free' },
        { title: 'DIKSHA Biology Diagrams & Quizzes', url: 'https://diksha.gov.in', type: 'free' },
      ],
    },
    '12th': {
      topics: [
        'Sexual Reproduction in Flowering Plants & Human Reproduction',
        'Principles of Inheritance, Variation & Molecular Genetics',
        'Evolution, Human Health & Disease',
        'Biotechnology: Principles, Processes & Applications',
        'Organisms, Populations, Ecosystem & Biodiversity Conservation',
      ],
      tips: 'Focus heavily on Genetics, Biotechnology, and Ecology; solve NCERT Exemplar and chapterwise MCQs.',
      resources: [
        { title: 'NCERT Class 12 Biology Textbook', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'Khan Academy Class 12 Biology (India)', url: 'https://www.khanacademy.org/science/in-in-class-12-biology-india', type: 'free' },
        { title: 'NTA Abhyas / NEET Practice', url: 'https://nta.ac.in', type: 'free' },
      ],
    },
  },
  'Social Science': {
    '9th': {
      topics: [
        'History: French Revolution, Socialism in Europe & Nazism',
        'Geography: India Size, Physical Features, Drainage & Climate',
        'Civics: Constitutional Design, Electoral Politics & Rights',
        'Economics: People as Resource, Poverty & Food Security',
      ],
      tips: 'Practice timeline charts for History, NCERT map work for Geography, and structured bullet answers for Civics.',
      resources: [
        { title: 'NCERT Class 9 Social Science Textbooks', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'DIKSHA Social Science Interactive', url: 'https://diksha.gov.in', type: 'free' },
      ],
    },
    '10th': {
      topics: [
        'History: Nationalism in Europe, Nationalism in India & Print Culture',
        'Geography: Resources, Agriculture, Minerals & Manufacturing',
        'Civics: Power Sharing, Federalism, Political Parties & Democracy',
        'Economics: Development, Sectors of Economy, Money & Globalisation',
      ],
      tips: 'Master map locations in History & Geography and write 3/5-mark answers using NCERT keywords.',
      resources: [
        { title: 'NCERT Class 10 Social Science Textbooks', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'CBSE Class 10 Social Science Sample Papers', url: 'https://cbseacademic.nic.in', type: 'free' },
      ],
    },
  },
  English: {
    '9th': {
      topics: ['Unseen Reading Comprehension', 'Grammar: Tenses, Modals & Reported Speech', 'Descriptive & Diary Writing', 'Beehive & Moments Literature'],
      tips: 'Write one short passage or summary daily and revise literature themes and character sketches.',
      resources: [{ title: 'NCERT Class 9 English (Beehive & Moments)', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
    '10th': {
      topics: ['Discursive & Case-Based Comprehension', 'Grammar: Determiners, Tenses & Subject-Verb Concord', 'Formal Letters & Analytical Paragraphs', 'First Flight & Footprints Without Feet'],
      tips: 'Stick to official CBSE/Board letter formats and quote concise literary lines where relevant.',
      resources: [{ title: 'NCERT Class 10 English Textbooks', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
    '11th': {
      topics: ['Unseen Passages & Note-Making', 'Debate, Speech & Advertisement Writing', 'Integrated Grammar', 'Hornbill & Snapshots Literature'],
      tips: 'Practice time-bound note-making summaries and crisp structured writing.',
      resources: [{ title: 'NCERT Class 11 English (Hornbill & Snapshots)', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
    '12th': {
      topics: ['Reading Comprehension & Inference', 'Notice, Invitation, Letter to Editor & Article Writing', 'Flamingo Prose & Poetry', 'Vistas Supplementary Reader'],
      tips: 'Practice long-answer comparative literature questions and follow board word limits strictly.',
      resources: [{ title: 'NCERT Class 12 English (Flamingo & Vistas)', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
  },
  'Computer Science': {
    '9th': {
      topics: ['Computer Systems & Operating Basics', 'Office Productivity & Presentation Tools', 'Cyber Safety & Ethics', 'Introductory Python / Scratch Logic'],
      tips: 'Practice hands-on flowcharts and basic Python print/loop scripts.',
      resources: [{ title: 'CBSE Class 9 Computer Applications Syllabus', url: 'https://cbseacademic.nic.in', type: 'free' }],
    },
    '10th': {
      topics: ['Networking & Internet Protocols', 'HTML5 & CSS Web Page Design', 'Cyber Ethics & Security', 'Foundational Programming Logic'],
      tips: 'Build clean HTML pages and trace code snippets step by step.',
      resources: [
        { title: 'CBSE Class 10 Computer Applications', url: 'https://cbseacademic.nic.in', type: 'free' },
        { title: 'MDN HTML & CSS Basics', url: 'https://developer.mozilla.org', type: 'free' },
      ],
    },
    '11th': {
      topics: ['Computer Systems & Boolean Logic', 'Problem Solving & Flowcharts', 'Python Fundamentals, Strings, Lists & Tuples', 'Dictionaries, Modules & Society/Cyber Law'],
      tips: 'Write small Python programs daily for loops, lists, and dictionaries without relying on copy-paste.',
      resources: [
        { title: 'NCERT Class 11 Computer Science', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'Official Python Tutorial', url: 'https://docs.python.org/3/tutorial/', type: 'free' },
      ],
    },
    '12th': {
      topics: ['Functions, Exception & File Handling (Text/Binary/CSV)', 'Data Structures: Stacks in Python', 'Computer Networks & Protocols', 'Relational Databases & SQL Queries'],
      tips: 'Practice SQL joins/aggregations and trace Python file-handling outputs carefully.',
      resources: [
        { title: 'NCERT Class 12 Computer Science', url: 'https://ncert.nic.in/textbook.php', type: 'free' },
        { title: 'W3Schools SQL Practice', url: 'https://www.w3schools.com/sql/', type: 'free' },
      ],
    },
  },
  Accountancy: {
    '11th': {
      topics: ['Accounting Principles & Standards', 'Journal, Ledger & Trial Balance', 'Bank Reconciliation, Depreciation & Bills', 'Financial Statements of Sole Proprietorship'],
      tips: 'Never skip Golden Rules of Debit/Credit and tally every Trial Balance practice set.',
      resources: [{ title: 'NCERT Class 11 Financial Accounting', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
    '12th': {
      topics: ['Partnership Accounting (Admission, Retirement, Dissolution)', 'Accounting for Share Capital & Debentures', 'Financial Statement Analysis & Accounting Ratios', 'Cash Flow Statements'],
      tips: 'Show clear working notes for Partnership adjustments and Cash Flow activities.',
      resources: [{ title: 'NCERT Class 12 Accountancy Part I & II', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
  },
  'Business Studies': {
    '11th': {
      topics: ['Nature & Purpose of Business', 'Forms of Business Organisations', 'Emerging Modes & Social Responsibility', 'Sources of Business Finance & Internal Trade'],
      tips: 'Use headings, diagrams, and real business examples for case-based questions.',
      resources: [{ title: 'NCERT Class 11 Business Studies', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
    '12th': {
      topics: ['Principles & Functions of Management', 'Planning, Organising, Staffing, Directing & Controlling', 'Financial Management & Financial Markets', 'Marketing Management & Consumer Protection'],
      tips: 'Practice identifying NCERT management principles/concepts in case studies.',
      resources: [{ title: 'NCERT Class 12 Business Studies', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
  },
  Economics: {
    '11th': {
      topics: ['Statistics for Economics: Data, Mean, Median, Mode & Dispersion', 'Correlation & Index Numbers', 'Microeconomics: Consumer Equilibrium & Demand', 'Production, Cost, Revenue & Market Forms'],
      tips: 'Practice labelled Demand/Cost diagrams and Statistics numerical formulas regularly.',
      resources: [{ title: 'NCERT Class 11 Economics & Statistics', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
    '12th': {
      topics: ['Macroeconomics: National Income & Money/Banking', 'Determination of Income & Employment', 'Government Budget & Balance of Payments', 'Indian Economic Development (1947 to Present)'],
      tips: 'Master National Income Numerical methods (Value Added, Income, Expenditure) and policy timelines.',
      resources: [{ title: 'NCERT Class 12 Macroeconomics & IED', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
  },
  History: {
    '11th': {
      topics: ['Writing and City Life (Mesopotamia)', 'An Empire Across Three Continents', 'Changing Cultural Traditions', 'Displacing Indigenous Peoples & Modernisation'],
      tips: 'Maintain comparative timelines and practice source-based passage questions.',
      resources: [{ title: 'NCERT Class 11 Themes in World History', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
    '12th': {
      topics: ['Bricks, Beads and Bones (Harappan Civilisation)', 'Kings, Farmers, Towns & Bhakti-Sufi Traditions', 'An Imperial Capital: Vijayanagara & Colonialism', 'Mahatma Gandhi, Nationalist Movement & Framing the Constitution'],
      tips: 'Practice NCERT source excerpts and map work across ancient, medieval, and modern themes.',
      resources: [{ title: 'NCERT Class 12 Themes in Indian History I-III', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
  },
  'Political Science': {
    '11th': {
      topics: ['Indian Constitution at Work & Fundamental Rights', 'Election System, Executive, Legislature & Judiciary', 'Federalism & Local Governments', 'Political Theory: Liberty, Equality, Justice & Rights'],
      tips: 'Connect constitutional articles and provisions with real civic examples.',
      resources: [{ title: 'NCERT Class 11 Political Science', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
    '12th': {
      topics: ['Contemporary World Politics & International Organisations', 'Security, Environment & Globalisation', 'Nation Building, Planned Development & Democratic Crisis', 'Recent Developments in Indian Politics'],
      tips: 'Revise key treaties, alliances, and post-independence Indian milestones with balanced dates.',
      resources: [{ title: 'NCERT Class 12 Political Science', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
  },
  Geography: {
    '11th': {
      topics: ['Interior of the Earth, Landforms & Geomorphic Processes', 'Atmospheric Circulation, Water & Oceans', 'India: Physiography, Drainage & Climate', 'Natural Vegetation & Natural Hazards'],
      tips: 'Practice labelled physical diagrams and India river/physiography maps.',
      resources: [{ title: 'NCERT Class 11 Geography Textbooks', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
    '12th': {
      topics: ['Human Geography: Population, Human Development & Activities', 'Transport, Communication & International Trade', 'India People and Economy: Resources & Agriculture', 'Planning, Sustainable Development & Geographical Data'],
      tips: 'Combine conceptual answers with data interpretation and India/World map identification.',
      resources: [{ title: 'NCERT Class 12 Geography Textbooks', url: 'https://ncert.nic.in/textbook.php', type: 'free' }],
    },
  },
};

function getSubjectEntry(subjectName, classLevel) {
  const canonical = canonicalizeSubjectName(subjectName);
  const byClass = SCHOOL_CURRICULUM_CATALOG[canonical]?.[classLevel];
  if (byClass) {
    return { name: canonical, ...byClass };
  }
  return {
    name: canonical,
    topics: [
      `Class ${classLevel.replace('th', '')} ${canonical} Core Concepts`,
      `NCERT & Board Syllabus Units for ${canonical}`,
      `Practice Questions & Chapter Revision`,
    ],
    tips: `Follow your official Class ${classLevel.replace('th', '')} ${canonical} syllabus and practice NCERT exercises regularly.`,
    resources: [
      { title: `NCERT Textbooks & Official Syllabus`, url: 'https://ncert.nic.in/textbook.php', type: 'free' },
      { title: `DIKSHA Learning Portal`, url: 'https://diksha.gov.in', type: 'free' },
    ],
  };
}

function parseSubjectsList(raw) {
  if (Array.isArray(raw)) {
    return raw.map(canonicalizeSubjectName).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(/[,&+/]/)
      .map(canonicalizeSubjectName)
      .filter(Boolean);
  }
  return [];
}

function inferSubjectsFromStreamText(streamText, classLevel) {
  const s = String(streamText || '').trim().toLowerCase();
  if (!s) return { streamLabel: '', subjects: [], warning: '' };

  if (/\bpcmb\b/.test(s)) {
    return { streamLabel: 'PCMB (Science)', subjects: ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English'], warning: '' };
  }
  if (/\bpcm\b|non[-\s]?medical/.test(s)) {
    return { streamLabel: 'PCM (Science)', subjects: ['Physics', 'Chemistry', 'Mathematics', 'English'], warning: '' };
  }
  if (/\bpcb\b|\bmedical\b/.test(s)) {
    return { streamLabel: 'PCB (Science)', subjects: ['Physics', 'Chemistry', 'Biology', 'English'], warning: '' };
  }
  if (/\bcommerce\b/.test(s)) {
    return { streamLabel: 'Commerce', subjects: ['Accountancy', 'Business Studies', 'Economics', 'English'], warning: '' };
  }
  if (/\barts\b|\bhumanities\b/.test(s)) {
    return { streamLabel: 'Arts / Humanities', subjects: ['History', 'Political Science', 'Geography', 'Economics', 'English'], warning: '' };
  }
  if (/\bscience\b/.test(s)) {
    if (classLevel === '9th' || classLevel === '10th') {
      return { streamLabel: 'School Core (Math & Science)', subjects: ['Mathematics', 'Science', 'Social Science', 'English'], warning: '' };
    }
    return {
      streamLabel: 'Science (PCM/PCB not narrowed)',
      subjects: ['Physics', 'Chemistry', 'English'],
      warning: 'You selected Science without specifying PCM or PCB; Mathematics/Biology was not assumed automatically.',
    };
  }

  // Literal subject list in stream field (e.g. "Physics, Chemistry, Math")
  const parsed = parseSubjectsList(streamText);
  if (parsed.length > 0) {
    return { streamLabel: parsed.join(', '), subjects: Array.from(new Set(parsed)), warning: '' };
  }
  return { streamLabel: '', subjects: [], warning: '' };
}

/**
 * Resolves Class 9–12 current stage subjects without fabricating missing fields.
 */
export function resolveSchoolSubjectsAndContext({
  classLevel,
  stream = '',
  focusSubjects = [],
  goal = '',
  targetExams = [],
  interests = [],
}) {
  const normalizedLevel = normalizeSchoolLevel(classLevel);
  const explicitFocus = Array.from(new Set(parseSubjectsList(focusSubjects)));
  const streamInfo = inferSubjectsFromStreamText(stream, normalizedLevel);
  const goalCombined = `${goal} ${(targetExams || []).join(' ')}`.trim();
  const goalRule = matchGoalGuide(goalCombined);
  const isTechGoal = /\b(software|coding|computer|developer|ai|ml|data scien|bca|b\.tech cs)\b/i.test(goalCombined);

  const missingDataNotes = [];
  let chosenSubjects = [];
  let streamLabel = streamInfo.streamLabel;
  if (streamInfo.warning) missingDataNotes.push(streamInfo.warning);

  if (explicitFocus.length > 0) {
    chosenSubjects = explicitFocus.slice(0, 6);
  } else if (normalizedLevel === '9th' || normalizedLevel === '10th') {
    chosenSubjects = ['Mathematics', 'Science', 'Social Science', 'English'];
    if (isTechGoal && !chosenSubjects.includes('Computer Science')) {
      chosenSubjects.push('Computer Science');
    }
  } else if (streamInfo.subjects.length > 0) {
    chosenSubjects = [...streamInfo.subjects];
    if (isTechGoal && !chosenSubjects.includes('Computer Science')) {
      chosenSubjects.push('Computer Science');
    }
  } else if (goalRule && goalRule.mandatory.length > 0) {
    const cleanMandatory = goalRule.mandatory.map(canonicalizeSubjectName).filter(Boolean);
    chosenSubjects = Array.from(new Set([...cleanMandatory, ...(isTechGoal ? ['Computer Science'] : []), 'English']));
    missingDataNotes.push(
      `Stream was not specified; core subjects (${cleanMandatory.join(', ')}) align with your goal "${goal || 'Selected Goal'}". Confirm your official school stream.`
    );
  } else {
    const interestSubjects = parseSubjectsList(interests).filter((sub) => Boolean(SCHOOL_CURRICULUM_CATALOG[sub]));
    if (interestSubjects.length > 0) {
      chosenSubjects = Array.from(new Set([...interestSubjects.slice(0, 4), 'English']));
    } else {
      chosenSubjects = ['English'];
      missingDataNotes.push(
        `Your Class ${normalizedLevel.replace('th', '')} stream/subjects were not specified, so we did not assume PCM, PCB, Commerce, or Arts. Select your stream or subjects in the Wizard for complete syllabus & teacher matching.`
      );
    }
  }

  return {
    classLevel: normalizedLevel,
    streamLabel,
    subjects: chosenSubjects,
    missingDataNotes,
    isTechGoal,
    goalRule,
  };
}

/**
 * Generates stage-grouped nodes for Class 9–12 students with real subject names,
 * NCERT syllabus topics, and study material.
 */
export function buildSchoolClassRoadmapNodes({
  classLevel,
  stream = '',
  focusSubjects = [],
  goal = '',
  targetExams = [],
  interests = [],
  budgetInr = null,
}) {
  const ctx = resolveSchoolSubjectsAndContext({
    classLevel,
    stream,
    focusSubjects,
    goal,
    targetExams,
    interests,
  });

  const classNum = ctx.classLevel.replace('th', '');
  const examLabel = targetExams.length > 0 ? targetExams.join(', ') : `Class ${classNum} School & Board Exams`;
  const stage1Title = `Class ${classNum} Core Subjects & NCERT Syllabus`;
  const stage2Title =
    ctx.classLevel === '9th' || ctx.classLevel === '10th'
      ? `Class ${classNum} Board/School Practice & Stream Readiness`
      : `Class ${classNum} Mock Tests, PYQs & Entrance Preparation (${examLabel})`;
  const stage3Title = goal
    ? `Next Milestone Bridge Toward ${goal}`
    : `Post-Class ${classNum} Higher Studies Transition`;

  const nodes = [];
  let order = 1;

  // Stage 1: Current Class Core Subjects (Real Subject Names — zero "Step 1 / Step 2")
  ctx.subjects.forEach((subjectName) => {
    const entry = getSubjectEntry(subjectName, ctx.classLevel);
    const missingBanner = ctx.missingDataNotes.length > 0 && subjectName === ctx.subjects[ctx.subjects.length - 1]
      ? ` Note: ${ctx.missingDataNotes[0]}`
      : '';

    nodes.push({
      title: `${entry.name}: Class ${classNum} Syllabus & Study Plan`,
      description: `Class ${classNum} ${entry.name} key units: ${entry.topics.join(', ')}.${missingBanner}`,
      type: 'education',
      category: 'learning',
      difficulty: ctx.classLevel === '11th' || ctx.classLevel === '12th' ? 'medium' : 'easy',
      estimatedDuration: '4-6 months',
      resources: entry.resources,
      tips: entry.tips,
      whyThis: `Builds your current Class ${classNum} ${entry.name} foundation required for school exams${goal ? ` and your ${goal} path` : ''}.`,
      metadata: {
        subject: entry.name,
        topics: entry.topics,
        stageIndex: 1,
        stageTitle: stage1Title,
        classLevel: ctx.classLevel,
      },
      order: order++,
    });
  });

  // Stage 2: Practice, Sample Papers & Goal Alignment (kept separate from Stage 1 subjects)
  const practiceSubjects = ctx.subjects.slice(0, 2);
  practiceSubjects.forEach((subName) => {
    const entry = getSubjectEntry(subName, ctx.classLevel);
    nodes.push({
      title: `${entry.name}: Chapterwise Practice, PYQs & Timed Tests`,
      description: `Solve NCERT Exemplar, previous-year questions, and timed chapter quizzes for Class ${classNum} ${entry.name} (${entry.topics.slice(0, 2).join(', ')}).`,
      type: 'practice',
      category: 'practice',
      difficulty: 'medium',
      estimatedDuration: '2-3 months',
      resources: [
        ...entry.resources.slice(0, 2),
        { title: 'CBSE / NCERT Exemplar & Sample Papers', url: 'https://cbseacademic.nic.in', type: 'free' },
      ],
      tips: 'Maintain an error log after every weekly test and revise weak formulas/concepts within 24 hours.',
      whyThis: `Accuracy and speed in ${entry.name} directly boost Class ${classNum} scores and competitive readiness.`,
      metadata: {
        subject: entry.name,
        topics: [`${entry.name} PYQs & Exemplar`, `${entry.name} Timed Chapter Tests`],
        stageIndex: 2,
        stageTitle: stage2Title,
        classLevel: ctx.classLevel,
      },
      order: order++,
    });
  });

  if (ctx.isTechGoal && !ctx.subjects.includes('Computer Science')) {
    nodes.push({
      title: `Computer Science: Introductory Logic & Coding Foundation`,
      description: `Build introductory programming skills alongside Class ${classNum} studies without overloading current school core subjects.`,
      type: 'skill',
      category: 'learning',
      difficulty: 'easy',
      estimatedDuration: '2 months',
      resources: [
        { title: 'freeCodeCamp Programming Basics (Free)', url: 'https://www.freecodecamp.org', type: 'free' },
        { title: 'Official Python Getting Started', url: 'https://www.python.org/about/gettingstarted/', type: 'free' },
      ],
      tips: 'Spend 30-45 minutes on weekends building small logic exercises after school homework is complete.',
      whyThis: `Gives early exposure to programming concepts aligned with ${goal || 'Technology'}.`,
      metadata: {
        subject: 'Computer Science',
        topics: ['Problem Solving & Flowcharts', 'Introductory Python / Programming Logic'],
        stageIndex: 2,
        stageTitle: stage2Title,
        classLevel: ctx.classLevel,
      },
      order: order++,
    });
  }

  // Stage 3: Future Transition / Application Stage
  const transitionDesc =
    ctx.classLevel === '9th' || ctx.classLevel === '10th'
      ? `After Class ${classNum}, review your strengths across ${ctx.subjects.join(', ')} to select the right Class 11–12 stream${goal ? ` for ${goal}` : ''}. (Estimate — not a guarantee)`
      : `Track upcoming entrance and college application portals for ${examLabel}${goal ? ` towards ${goal}` : ''}, keeping documents and eligibility verified. (Estimate — not a guarantee)`;

  nodes.push({
    title:
      ctx.classLevel === '9th' || ctx.classLevel === '10th'
        ? `Stream Selection & Senior Secondary Transition`
        : `Entrance Applications, Eligibility & College Shortlisting`,
    description: transitionDesc,
    type: 'application',
    category: 'milestone',
    difficulty: 'medium',
    estimatedDuration: '1-2 months',
    resources: [
      { title: 'National Testing Agency (NTA) Portals', url: 'https://nta.ac.in', type: 'free' },
      { title: 'National Career Service (India)', url: 'https://www.ncs.gov.in', type: 'free' },
    ],
    tips:
      budgetInr !== null && budgetInr !== undefined
        ? 'Check government colleges, state quotas, and scholarship portals alongside your budget.'
        : 'Shortlist both dream institutions and safe backup options based on verified eligibility criteria.',
    whyThis: `Ensures a smooth, well-informed step after completing Class ${classNum}.`,
    metadata: {
      subject: ctx.subjects[0] || 'English',
      topics:
        ctx.classLevel === '9th' || ctx.classLevel === '10th'
          ? ['Post-10th Stream Evaluation', 'Future Exam Overview']
          : ['Entrance Exam Timelines', 'College & Scholarship Shortlisting'],
      stageIndex: 3,
      stageTitle: stage3Title,
      classLevel: ctx.classLevel,
    },
    order: order++,
  });

  return {
    nodes,
    context: ctx,
  };
}
