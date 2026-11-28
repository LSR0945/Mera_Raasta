import { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { INDIAN_STATES } from '../../data/indiaGeography';

// ═══ Single Select Dark Dropdown ═══
function DarkDropdown({ label, value, options, placeholder, onSelect, searchPlaceholder }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = options.filter(o => !search || o.toLowerCase().includes(search.toLowerCase()));

  return (
    <div ref={ref} className="relative">
      <label className="text-sm text-zinc-600 font-semibold mb-1 block">{label}</label>
      <button type="button" onClick={() => setOpen(!open)}
        className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-3 text-left text-sm transition-all hover:border-emerald-400 focus:border-emerald-500 focus:outline-none">
        <span className={value ? 'text-zinc-900' : 'text-zinc-400'}>{value || placeholder}</span>
        <span className="absolute right-4 top-[2.3rem] text-zinc-400 text-xs">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-zinc-200 rounded-xl shadow-xl max-h-72 overflow-hidden">
          {options.length > 10 && (
            <div className="p-2 border-b border-zinc-100">
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder || 'Search...'} autoFocus
                className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-emerald-500" />
            </div>
          )}
          <div className="max-h-60 overflow-y-auto custom-scrollbar">
            {filtered.length === 0 ? (
              <div className="px-4 py-3 text-zinc-500 text-sm">No results found</div>
            ) : filtered.map(opt => (
              <button key={opt} type="button"
                onClick={() => { onSelect(opt); setOpen(false); setSearch(''); }}
                className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${value === opt ? 'bg-emerald-600 text-white' : 'text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900'}`}>
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ═══ Multi Select Dropdown — Interests/Skills ke liye ═══
function MultiSelectDropdown({ label, values, options, placeholder, onToggle, searchPlaceholder, pin = [], badges = {} }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Goal ke mandatory/suggested options sabse UPAR dikhao (pin) + badge ke saath
  const ordered = [...pin.filter(p => options.includes(p)), ...options.filter(o => !pin.includes(o))];
  const filtered = ordered.filter(o => !search || o.toLowerCase().includes(search.toLowerCase()));
  const displayText = values.length > 0 ? `${values.length} selected` : placeholder;

  return (
    <div ref={ref} className="relative">
      <label className="text-sm text-zinc-600 font-semibold mb-1 block">{label}</label>
      <button type="button" onClick={() => setOpen(!open)}
        className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-3 text-left text-sm transition-all hover:border-emerald-400 focus:border-emerald-500 focus:outline-none">
        <span className={values.length > 0 ? 'text-zinc-900' : 'text-zinc-400'}>{displayText}</span>
        <span className="absolute right-4 top-[2.3rem] text-zinc-400 text-xs">{open ? '▲' : '▼'}</span>
      </button>
      {/* Selected tags */}
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {values.map(v => (
            <span key={v} className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] font-medium text-emerald-800">
              {v}
              <button type="button" onClick={(e) => { e.stopPropagation(); onToggle(v); }} className="text-emerald-700 hover:text-zinc-900">×</button>
            </span>
          ))}
        </div>
      )}
      {open && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-zinc-200 rounded-xl shadow-xl max-h-80 overflow-hidden">
          <div className="p-2 border-b border-zinc-100">
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder || 'Search...'} autoFocus
              className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-emerald-500" />
          </div>
          <div className="max-h-64 overflow-y-auto custom-scrollbar">
            {filtered.length === 0 ? (
              <div className="px-4 py-3 text-zinc-500 text-sm">No results found</div>
            ) : filtered.map(opt => {
              const isSelected = values.includes(opt);
              return (
                <button key={opt} type="button" onClick={() => onToggle(opt)}
                  className={`w-full text-left px-4 py-2 text-sm transition-colors flex items-center gap-2 ${isSelected ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900'}`}>
                  <span className={`w-4 h-4 rounded border flex items-center justify-center text-[10px] shrink-0 ${isSelected ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-zinc-300'}`}>
                    {isSelected && '✓'}
                  </span>
                  {opt}
                  {badges[opt] && (
                    <span className={`ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${badges[opt] === 'mandatory' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                      {badges[opt] === 'mandatory' ? '🔒 Mandatory' : '⭐ Suggested'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ═══ India Government Interests — CBSE + UGC + AICTE + NSQF ═══
const GOVT_INTERESTS = [
  // CBSE Science
  'Physics', 'Chemistry', 'Mathematics', 'Biology', 'Computer Science', 'Electronics', 'Biotechnology', 'Environmental Science', 'Statistics',
  // CBSE Commerce
  'Accountancy', 'Business Studies', 'Economics', 'Finance', 'Entrepreneurship',
  // CBSE Humanities
  'History', 'Geography', 'Political Science', 'Sociology', 'Psychology', 'Philosophy', 'English Literature', 'Hindi Literature', 'Sanskrit', 'Tamil Literature', 'Bengali Literature', 'Marathi Literature', 'Gujarati Literature', 'Kannada Literature', 'Malayalam Literature', 'Telugu Literature', 'Punjabi Literature', 'Urdu Literature', 'Maithili', 'Konkani', 'Odia', 'Assamese', 'Kashmiri', 'Sindhi', 'Santhali', 'Dogri', 'Bodo', 'Manipuri', 'Nepali', 'Pali', 'Prakrit', 'Arabic', 'Persian', 'French', 'German', 'Spanish', 'Chinese', 'Japanese', 'Korean', 'Russian',
  // Engineering (AICTE)
  'Computer Science Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering', 'Electronics Engineering', 'Electronics & Communication', 'Information Technology', 'Chemical Engineering', 'Aerospace Engineering', 'Automobile Engineering', 'Biomedical Engineering', 'Biotechnology Engineering', 'Mining Engineering', 'Metallurgical Engineering', 'Textile Engineering', 'Food Technology', 'Agricultural Engineering', 'Environmental Engineering', 'Industrial Engineering', 'Production Engineering', 'Mechatronics Engineering', 'Robotics Engineering', 'Petroleum Engineering', 'Naval Architecture', 'Instrumentation Engineering', 'Power Engineering', 'Construction Engineering', 'Structural Engineering', 'Transportation Engineering', 'Water Resources Engineering', 'Geotechnical Engineering', 'Architecture & Planning', 'Urban Planning', 'Interior Design',
  // Medical (NMC)
  'Medicine (MBBS)', 'Dentistry (BDS)', 'Ayurveda (BAMS)', 'Homeopathy (BHMS)', 'Siddha (BSMS)', 'Unani (BUMS)', 'Nursing (B.Sc Nursing)', 'Pharmacy (B.Pharm)', 'Physiotherapy (BPT)', 'Occupational Therapy', 'Optometry', 'Laboratory Technology', 'Radiology & Imaging', 'Anesthesia Technology', 'Cardiac Technology', 'Dialysis Technology', 'Emergency Medicine', 'Forensic Science', 'Medical Lab Technology', 'Nuclear Medicine', 'Prosthetics & Orthotics', 'Speech & Hearing', 'Radiation Therapy',
  // Management (AICTE)
  'MBA', 'BBA', 'B.Com', 'Commerce', 'Hotel Management', 'Tourism Management', 'Hospital Administration', 'Retail Management', 'Supply Chain Management', 'Logistics Management', 'Human Resource Management', 'Marketing Management', 'Finance Management', 'Operations Management', 'International Business', 'Rural Management', 'Healthcare Management', 'Banking & Insurance', 'Digital Business Management',
  // Law (BCI)
  'Law (LLB)', 'Integrated Law (BA LLB)', 'Corporate Law', 'Criminal Law', 'International Law', 'Constitutional Law', 'Cyber Law', 'Intellectual Property Law', 'Taxation Law', 'Labour Law', 'Family Law', 'Environmental Law', 'Human Rights Law',
  // Design (COA/ Council of Architecture)
  'Fashion Design', 'Interior Design', 'Graphic Design', 'Product Design', 'Textile Design', 'UX/UI Design', 'Game Design', 'Animation & VFX', 'Film Making', 'Visual Communication', 'Industrial Design', 'Jewellery Design', 'Footwear Design', 'Ceramic Design', 'Furniture Design', 'Transportation Design',
  // IT/Computer
  'Web Development', 'Mobile App Development', 'Data Science', 'Artificial Intelligence', 'Machine Learning', 'Deep Learning', 'Natural Language Processing', 'Computer Vision', 'Cyber Security', 'Ethical Hacking', 'Cloud Computing', 'AWS', 'Azure', 'DevOps', 'Blockchain', 'IoT (Internet of Things)', 'Big Data Analytics', 'Business Intelligence', 'Software Engineering', 'Database Management', 'Networking', 'System Administration', 'Game Development', 'AR/VR Development',
  // Agriculture (ICAR)
  'Agriculture (B.Sc)', 'Horticulture', 'Forestry', 'Fisheries Science', 'Dairy Science', 'Food Science & Technology', 'Agricultural Biotechnology', 'Agricultural Economics', 'Agricultural Engineering', 'Plant Pathology', 'Entomology', 'Soil Science', 'Agronomy', 'Animal Husbandry', 'Veterinary Science', 'Sericulture', 'Floriculture',
  // Education (NCTE)
  'Teaching (B.Ed)', 'Elementary Education (D.El.Ed)', 'Special Education', 'Physical Education (B.P.Ed)', 'Early Childhood Education', 'Educational Psychology', 'Educational Technology', 'Guidance & Counselling',
  // Media (UGC)
  'Journalism', 'Mass Communication', 'Public Relations', 'Advertising', 'Media Studies', 'Film Studies', 'Theatre', 'Drama', 'Dance', 'Music (Vocal/Instrumental)', 'Fine Arts (BFA)', 'Visual Arts', 'Applied Arts', 'Photography', 'Print Media', 'Broadcast Journalism', 'Digital Media', 'Social Media Management',
  // Defence
  'Defence Studies', 'Military Science', 'Nautical Science', 'Aviation', 'Aeronautical Science', 'Ship Building',
  // Government Exams
  'UPSC Preparation', 'SSC Preparation', 'Banking Preparation', 'Railway Preparation', 'State PSC', 'Teaching (CTET/NET)', 'GATE Preparation', 'CAT Preparation', 'CLAT Preparation', 'NDA Preparation', 'CDS Preparation',
  // Vocational (NSDC/MSDE)
  'Electrical Work', 'Plumbing', 'Welding', 'Carpentry', 'Automobile Repair', 'Beauty & Wellness', 'Healthcare Assistant', 'Paramedical', 'Food Processing', 'Printing Technology', 'Leather Technology', 'Glass & Ceramics', 'Domestic & Tourism', 'Hospitality & Tourism',
  // Sports
  'Sports Science', 'Yoga', 'Physical Fitness', 'Sports Management', 'Coaching',
  // Other
  'Library Science', 'Social Work', 'Criminology', 'Demography', 'Linguistics', 'Translation Studies', 'Genealogy', 'Archaeology', 'Museology',
];

// ═══ Goal → Subject guide ab BACKEND se aata hai ═══
// GET /api/v1/education/goal-subjects?goal=... — isme GoI regulations (NMC/AICTE/ICAI/NCHMCT/UPSC)
// ke subject rules + live data.gov.in AISHE govt stats dono milte hain. Frontend me alag map ki zaroorat nahi.

// ═══ India Government Skills — NSQF Aligned ═══
const GOVT_SKILLS = [
  'Programming', 'Web Development', 'Mobile App Development', 'Data Analysis', 'Data Science',
  'Database Management', 'Cloud Computing', 'Cyber Security', 'Network Administration',
  'Mathematics', 'Statistics', 'Physics', 'Chemistry', 'Biology',
  'Communication', 'Public Speaking', 'Presentation Skills', 'Negotiation', 'Team Leadership',
  'Project Management', 'Time Management', 'Critical Thinking', 'Problem Solving',
  'Analytical Thinking', 'Logical Reasoning', 'Decision Making',
  'English Writing', 'Hindi Writing', 'Creative Writing', 'Technical Writing', 'Report Writing',
  'Content Creation', 'Copywriting', 'Editing & Proofreading',
  'Creativity', 'Design Thinking', 'Innovation', 'Research Skills',
  'Financial Literacy', 'Accounting', 'Taxation', 'Auditing', 'Budgeting',
  'Cooking', 'First Aid', 'Swimming', 'Driving', 'Home Management',
  'Fashion Styling', 'Interior Decoration', 'Photography', 'Video Editing',
  'Graphic Design', 'UI/UX Design', 'Animation',
  'Agriculture', 'Animal Husbandry', 'Food Processing',
  'Mechanical Aptitude', 'Electrical Aptitude', 'Computer Hardware', 'Networking Hardware',
  'Marketing', 'Sales', 'Customer Service', 'Retail Management',
  'Foreign Language (English)', 'Foreign Language (French)', 'Foreign Language (German)',
  'Foreign Language (Japanese)', 'Foreign Language (Chinese)', 'Foreign Language (Spanish)',
  'Yoga', 'Meditation', 'Stress Management',
  'Social Media Management', 'SEO', 'Digital Marketing', 'Email Marketing',
];

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ educationLevel: '12th', interests: [], skills: [], budget: 'medium', state: '', district: '', city: '', careerGoals: { dreamJob: '', shortTerm: '', longTerm: '' } });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // ═══ Re-edit support — purana profile load karo ═══
  // Onboarding dobara khole toh existing data form me aa jaye, warna submit
  // karne par purana profile wipe ho jata tha (data loss fix).
  useEffect(() => {
    api.get('/profile').then(({ data }) => {
      const p = data?.data?.profile;
      if (!p) return;
      setForm(f => ({
        ...f,
        educationLevel: p.educationLevel || f.educationLevel,
        interests: Array.isArray(p.interests) ? p.interests : f.interests,
        skills: Array.isArray(p.skills) ? p.skills.map(s => (typeof s === 'string' ? s : s.name)).filter(Boolean) : f.skills,
        budget: p.budget || f.budget,
        state: p.location?.state || f.state,
        district: p.location?.district || f.district,
        city: p.location?.city || f.city,
        careerGoals: { dreamJob: '', shortTerm: '', longTerm: '', ...(p.careerGoals || {}) },
      }));
    }).catch(() => { /* naya user hai toh default form rehne do */ });
  }, []);

  const statesList = useMemo(() => INDIAN_STATES.map(s => s.state), []);

  const districtsList = useMemo(() => {
    if (!form.state) return [];
    const found = INDIAN_STATES.find(s => s.state === form.state);
    return found ? found.districts : [];
  }, [form.state]);

  const citiesList = useMemo(() => {
    if (!form.district) return [form.district];
    const cityMap = {
      'Mumbai': ['Mumbai', 'Andheri', 'Bandra', 'Borivali', 'Dadar', 'Thane'],
      'Delhi': ['New Delhi', 'Connaught Place', 'Karol Bagh', 'Rohini', 'Dwarka', 'Saket'],
      'Chennai': ['Chennai', 'Adyar', 'Anna Nagar', 'T. Nagar', 'Velachery'],
      'Bangalore Urban': ['Bangalore', 'Whitefield', 'Koramangala', 'HSR Layout', 'Electronic City'],
      'Hyderabad': ['Hyderabad', 'Secunderabad', 'HITEC City', 'Gachibowli', 'Madhapur'],
      'Kolkata': ['Kolkata', 'Salt Lake', 'New Town', 'Park Street', 'Howrah'],
      'Pune': ['Pune', 'Hinjewadi', 'Kharadi', 'Wakad', 'Baner'],
      'Ahmedabad': ['Ahmedabad', 'SG Highway', 'Vastrapur', 'Satellite', 'Bopal'],
      'Jaipur': ['Jaipur', 'Malviya Nagar', 'Mansarovar', 'Vaishali Nagar'],
      'Lucknow': ['Lucknow', 'Gomti Nagar', 'Hazratganj', 'Alambagh'],
      'Kanpur Nagar': ['Kanpur', 'Civil Lines', 'Swaroop Nagar'],
      'Nagpur': ['Nagpur', 'Dharampeth', 'Sadar'],
      'Indore': ['Indore', 'Vijay Nagar', 'Palasia'],
      'Bhopal': ['Bhopal', 'MP Nagar', 'Kolar Road'],
      'Patna': ['Patna', 'Boring Road', 'Bailey Road'],
      'Visakhapatnam': ['Visakhapatnam', 'MVP Colony', 'Dwaraka Nagar'],
      'Surat': ['Surat', 'Athwa', 'Vesu'],
      'Coimbatore': ['Coimbatore', 'RS Puram', 'Gandhipuram'],
      'Ernakulam': ['Kochi', 'Kakkanad', 'Edappally'],
      'Thiruvananthapuram': ['Thiruvananthapuram', 'Kazhakootam'],
      'Kamrup Metro': ['Guwahati', 'GS Road', 'Fatasil'],
      'Chandigarh': ['Chandigarh', 'Sector 17', 'Sector 22'],
      'Gautam Buddha Nagar': ['Noida', 'Greater Noida', 'Dadri'],
      'Ghaziabad': ['Ghaziabad', 'Indirapuram', 'Vaishali'],
      'Gurugram': ['Gurugram', 'Cyber Hub', 'DLF Phase 1-5'],
      'Faridabad': ['Faridabad', 'NIT', 'Sector 15-89'],
      'Dehradun': ['Dehradun', 'Rajpur Road', 'Clock Tower'],
      'Haridwar': ['Haridwar', 'Roorkee', 'BHEL'],
      'Meerut': ['Meerut', 'Saket', 'Modinagar'],
      'Agra': ['Agra', 'Sadar Bazaar', 'Tajganj'],
      'Varanasi': ['Varanasi', 'Lanka', 'Sigra'],
      'Prayagraj': ['Prayagraj', 'Civil Lines', 'Katra'],
      'Ranchi': ['Ranchi', 'Doranda', 'Kanke'],
      'Jodhpur': ['Jodhpur', 'Paota', 'Ratanada'],
      'Udaipur': ['Udaipur', 'Hiran Magri', 'Sukhadia Circle'],
      'Kota': ['Kota', 'Talwandi', 'Vigyan Nagar'],
    };
    const districtCities = cityMap[form.district] || [];
    return [...new Set([form.district, ...districtCities])];
  }, [form.district]);

  const toggleItem = (field, item) => {
    setForm(prev => ({
      ...prev,
      [field]: prev[field].includes(item) ? prev[field].filter(i => i !== item) : [...prev[field], item]
    }));
  };

  // Goal ke subject guide — backend se aata hai (GoI regulations rules + live data.gov.in AISHE stats)
  const [goalGuide, setGoalGuide] = useState(null); // { matched, guide:{mandatory,suggested,note}, govt:{summary,source} }

  // Dream job badle to guide dobara fetch karo (400ms debounce)
  useEffect(() => {
    const dream = (form.careerGoals.dreamJob || '').trim();
    if (!dream) { setGoalGuide(null); return; }
    const t = setTimeout(() => {
      api.get('/education/goal-subjects', { params: { goal: dream } })
        .then(({ data }) => setGoalGuide(data?.data || null))
        .catch(() => setGoalGuide(null));
    }, 400);
    return () => clearTimeout(t);
  }, [form.careerGoals.dreamJob]);

  // Interests step par aao to goal ke MANDATORY subjects automatic select ho jayein
  useEffect(() => {
    if (step !== 3 || !goalGuide?.matched || !goalGuide.guide?.mandatory?.length) return;
    setForm(prev => {
      const missing = goalGuide.guide.mandatory.filter(m => !prev.interests.includes(m) && GOVT_INTERESTS.includes(m));
      if (!missing.length) return prev;
      return { ...prev, interests: [...prev.interests, ...missing] };
    });
  }, [step, goalGuide]);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await api.post('/profile/complete-onboarding', form);
      toast.success('Onboarding complete!');
      navigate('/dashboard');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
    finally { setLoading(false); }
  };

  const stepLabels = ['Level', 'Location', 'Goals', 'Interests', 'Skills', 'Budget'];

  return (
    <div className="max-w-2xl mx-auto">
      {/* Back to dashboard — onboarding ke HAR step se wapas ja sako */}
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <button onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-zinc-700 hover:text-zinc-900 text-sm font-bold bg-white hover:bg-zinc-50 border border-zinc-200 px-4 py-2 rounded-xl shadow-xs transition-all">
          {'\u2190'} Back to Dashboard
        </button>
        <span className="text-xs text-zinc-500 font-semibold">Step {step + 1} of 6</span>
      </div>
      <div className="flex gap-2 mb-8">
        {stepLabels.map((l, i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${i <= step ? 'bg-emerald-600' : 'bg-zinc-200'}`} />
        ))}
      </div>

      {/* Step 0: Education Level */}
      {step === 0 && (
        <div>
          <h1 className="text-2xl font-bold mb-6 text-zinc-900">What&apos;s your current education stage?</h1>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { id: '9th', label: 'Class 9', desc: 'Secondary school foundation' },
              { id: '10th', label: 'Class 10', desc: 'Board exams & stream selection' },
              { id: '11th', label: 'Class 11', desc: 'Higher secondary first year' },
              { id: '12th', label: 'Class 12', desc: 'Boards & competitive entrance' },
              { id: 'diploma', label: 'Polytechnic / Diploma', desc: 'Technical & vocational tracks' },
              { id: 'undergraduate', label: 'Undergraduate', desc: 'B.Tech, B.Sc, B.Com, BA, MBBS, etc.' },
              { id: 'postgraduate', label: 'Postgraduate', desc: 'M.Tech, MBA, M.Sc, etc.' },
              { id: 'job_seeker', label: 'Job Seeker', desc: 'Looking for entry/first job' },
              { id: 'career_switcher', label: 'Career Switcher', desc: 'Transitioning to new domain' },
            ].map((item) => (
              <button key={item.id} onClick={() => { setForm({ ...form, educationLevel: item.id }); setStep(1); }}
                className={`p-4 rounded-xl border-2 text-left font-semibold transition-all ${form.educationLevel === item.id ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : 'border-zinc-200 text-zinc-700 hover:border-zinc-300 bg-white'}`}>
                <div className="text-sm font-bold text-zinc-900">{item.label}</div>
                <div className="text-xs text-zinc-500 font-normal mt-0.5">{item.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}


      {/* Step 1: Location */}
      {step === 1 && (
        <div>
          <h1 className="text-2xl font-bold mb-6 text-zinc-900">Where are you from?</h1>
          <div className="space-y-4">
            <DarkDropdown label="State *" value={form.state} options={statesList} placeholder="Select State"
              searchPlaceholder="Search state..." onSelect={(val) => setForm({ ...form, state: val, district: '', city: '' })} />
            {form.state && districtsList.length > 0 && (
              <DarkDropdown label="District *" value={form.district} options={districtsList} placeholder="Select District"
                searchPlaceholder="Search district..." onSelect={(val) => setForm({ ...form, district: val, city: '' })} />
            )}
            {form.district && citiesList.length > 0 && (
              <DarkDropdown label="City *" value={form.city} options={citiesList} placeholder="Select City"
                searchPlaceholder="Search city..." onSelect={(val) => setForm({ ...form, city: val })} />
            )}
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={() => setStep(0)} className="bg-zinc-100 text-zinc-700 px-6 py-3 rounded-xl font-bold text-sm hover:bg-zinc-200 border border-zinc-200">← Back</button>
            <button onClick={() => setStep(2)} disabled={!form.state || !form.district || !form.city}
              className="flex-1 bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-emerald-700 disabled:opacity-50">Next</button>
          </div>
        </div>
      )}

      {/* Step 2: Career Goals */}
      {step === 2 && (
        <div>
          <h1 className="text-2xl font-bold mb-2 text-zinc-900">What&apos;s your career goal?</h1>
          <p className="text-xs text-zinc-500 mb-4">Tell us your target career first so we can suggest matching subjects and skills.</p>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-zinc-600 font-semibold mb-1 block">Dream Job / Career *</label>
              <input type="text" value={form.careerGoals.dreamJob}
                onChange={e => setForm({ ...form, careerGoals: { ...form.careerGoals, dreamJob: e.target.value } })}
                placeholder="e.g. Doctor, Software Engineer, Chartered Accountant"
                className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-3 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-emerald-500" />
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={() => setStep(1)} className="bg-zinc-100 text-zinc-700 px-6 py-3 rounded-xl font-bold text-sm hover:bg-zinc-200 border border-zinc-200">← Back</button>
            <button onClick={() => setStep(3)} disabled={!form.careerGoals.dreamJob.trim()}
              className="flex-1 bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-emerald-700 disabled:opacity-50">Next</button>
          </div>
        </div>
      )}

      {/* Step 3: Interests — Multi Select Dropdown */}
      {step === 3 && (
        <div>
          <h1 className="text-2xl font-bold mb-2 text-zinc-900">Select your interests</h1>
          <p className="text-xs text-zinc-500 mb-4">Choose subjects aligned with your goal across CBSE, UGC, and AICTE streams.</p>

          {/* Goal subject guide */}
          {goalGuide?.matched && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-1.5">
              <p className="text-sm font-bold text-emerald-800">Goal: {form.careerGoals.dreamJob}</p>
              {goalGuide.guide.mandatory.length > 0 ? (
                <p className="text-xs text-zinc-800">
                  <span className="font-bold text-red-700">Mandatory subjects:</span> {goalGuide.guide.mandatory.join(', ')}
                  <span className="text-zinc-600"> — auto-selected for this career path</span>
                </p>
              ) : (
                <p className="text-xs text-zinc-800">
                  <span className="font-bold text-amber-700">No mandatory subjects:</span>
                  <span className="text-zinc-600"> Any stream is eligible — choose what interests you</span>
                </p>
              )}
              {goalGuide.guide.suggested.filter(s => GOVT_INTERESTS.includes(s)).length > 0 && (
                <p className="text-xs text-zinc-600">
                  💡 Suggested: {goalGuide.guide.suggested.filter(s => GOVT_INTERESTS.includes(s)).join(', ')}
                </p>
              )}
              <p className="text-[11px] text-zinc-500">{goalGuide.guide.note}</p>
              {goalGuide.govt?.summary && (
                <p className="text-[11px] text-emerald-700">
                  🏛️ {goalGuide.govt.summary} <span className="text-zinc-500">(Source: {goalGuide.govt.source})</span>
                </p>
              )}
            </div>
          )}

          <MultiSelectDropdown label="Interests *" values={form.interests} options={GOVT_INTERESTS}
            placeholder="Click to select interests..." searchPlaceholder="Search interests..."
            onToggle={(item) => toggleItem('interests', item)}
            pin={goalGuide?.matched ? [...goalGuide.guide.mandatory, ...goalGuide.guide.suggested.filter(s => GOVT_INTERESTS.includes(s))] : []}
            badges={goalGuide?.matched ? {
              ...Object.fromEntries(goalGuide.guide.suggested.filter(s => GOVT_INTERESTS.includes(s)).map(s => [s, 'suggested'])),
              ...Object.fromEntries(goalGuide.guide.mandatory.filter(m => GOVT_INTERESTS.includes(m)).map(m => [m, 'mandatory'])),
            } : {}} />
          <div className="flex gap-3 mt-6">
            <button onClick={() => setStep(2)} className="bg-zinc-100 text-zinc-700 px-6 py-3 rounded-xl font-bold text-sm hover:bg-zinc-200 border border-zinc-200">← Back</button>
            <button onClick={() => setStep(4)} disabled={form.interests.length === 0}
              className="flex-1 bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-emerald-700 disabled:opacity-50">Next</button>
          </div>
        </div>
      )}

      {/* Step 4: Skills — Multi Select Dropdown */}
      {step === 4 && (
        <div>
          <h1 className="text-2xl font-bold mb-2 text-zinc-900">Select your skills</h1>
          <p className="text-xs text-zinc-500 mb-4">NSQF (National Skills Qualifications Framework) aligned skills</p>
          <MultiSelectDropdown label="Skills *" values={form.skills} options={GOVT_SKILLS}
            placeholder="Click to select skills..." searchPlaceholder="Search skills..."
            onToggle={(item) => toggleItem('skills', item)} />
          <div className="flex gap-3 mt-6">
            <button onClick={() => setStep(3)} className="bg-zinc-100 text-zinc-700 px-6 py-3 rounded-xl font-bold text-sm hover:bg-zinc-200 border border-zinc-200">← Back</button>
            <button onClick={() => setStep(5)} disabled={form.skills.length === 0}
              className="flex-1 bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-emerald-700 disabled:opacity-50">Next</button>
          </div>
        </div>
      )}

      {/* Step 5: Budget */}
      {step === 5 && (
        <div>
          <h1 className="text-2xl font-bold mb-6 text-zinc-900">Education budget</h1>
          <div className="grid grid-cols-2 gap-3">
            {['low', 'medium', 'high', 'very_high'].map((b) => (
              <button key={b} onClick={() => setForm({ ...form, budget: b })}
                className={`p-4 rounded-xl border-2 text-left font-semibold capitalize transition-all ${form.budget === b ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : 'border-zinc-200 text-zinc-700 bg-white hover:border-zinc-300'}`}>
                {b.replace('_', ' ')}
              </button>
            ))}
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={() => setStep(4)} className="bg-zinc-100 text-zinc-700 px-6 py-3 rounded-xl font-bold text-sm hover:bg-zinc-200 border border-zinc-200">← Back</button>
            <button onClick={handleSubmit} disabled={loading}
              className="flex-1 bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-emerald-700 disabled:opacity-50">
              {loading ? 'Saving...' : 'Complete Onboarding'}
            </button>
          </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.12); border-radius: 3px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(0,0,0,0.22); }
      `}</style>
    </div>
  );
}