import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { roadmapAPI } from '../../api/roadmap';
import { useLanguage } from '../../contexts/LanguageContext';
import toast from 'react-hot-toast';
import BackButton from '../../components/common/BackButton';

const STEP_ICONS = { setup: '\u2699\uFE0F', education: '\uD83D\uDCD6', course: '\uD83C\uDF93', project: '\uD83D\uDD28', skill: '\u26A1', interview: '\uD83C\uDFA4', resume: '\uD83D\uDCC4', internship: '\uD83D\uDCBC', job: '\uD83D\uDE80', practice: '\uD83C\uDFCB\uFE0F', application: '\uD83D\uDCE3', milestone: '\uD83C\uDFC1', profile: '\uD83D\uDC64', general: '\uD83D\uDCCC' };
const DIFFICULTY_badges = { easy: 'bg-emerald-50 text-emerald-700 border border-emerald-200', medium: 'bg-amber-50 text-amber-700 border border-amber-200', hard: 'bg-rose-50 text-rose-700 border border-rose-200' };

const CAREER_OPTIONS = [
  'Software Engineer', 'Data Scientist', 'Doctor', 'MBA', 'Law',
  'Teacher', 'Civil Services (UPSC)', 'Banking', 'Designer',
  'Fashion Design', 'Graphic Design', 'Interior Design',
  'AI/ML Engineer', 'Cyber Security', 'Cloud Computing',
  'Nursing', 'Pharmacy', 'Agriculture', 'Journalism',
  'Hotel Management', 'Chartered Accountant', 'Company Secretary',
  'Mechanical Engineer', 'Civil Engineer', 'Electrical Engineer',
  'Digital Marketing', 'Content Creator', 'Photographer',
  'Defence (NDA/CDS)', 'Police (SSC)', 'Railways',
];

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
      <label className="text-sm text-zinc-600 mb-1 block">{label}</label>
      <button type="button" onClick={() => setOpen(!open)}
        className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-3 text-left text-sm transition-all hover:border-emerald-400 focus:border-emerald-500 focus:outline-none">
        <span className={value ? 'text-zinc-900' : 'text-zinc-400'}>{value || placeholder}</span>
        <span className="absolute right-4 top-[2.3rem] text-zinc-400 text-xs">{open ? '\u25B2' : '\u25BC'}</span>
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

function CountUp({ target, suffix = '' }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (target === 0) { setVal(0); return; }
    let start = 0;
    const step = Math.max(1, Math.floor(target / 30));
    const timer = setInterval(() => { start += step; if (start >= target) { setVal(target); clearInterval(timer); } else setVal(start); }, 30);
    return () => clearInterval(timer);
  }, [target]);
  return <>{val}{suffix}</>;
}

function Particles({ count = 20 }) {
  const particles = useMemo(() => Array.from({ length: count }, (_, i) => ({
    id: i, left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`,
    size: Math.random() * 4 + 1, delay: Math.random() * 5, duration: Math.random() * 10 + 10,
  })), [count]);
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map(p => (
        <div key={p.id} className="absolute rounded-full bg-emerald-500/10"
          style={{ left: p.left, top: p.top, width: p.size, height: p.size, animation: `float ${p.duration}s ease-in-out ${p.delay}s infinite` }} />
      ))}
    </div>
  );
}

function MilestonePopup({ milestone }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 backdrop-blur-xs">
      <div className="relative bg-white border border-zinc-200 rounded-3xl p-10 text-center max-w-sm mx-4 animate-bounce-in shadow-2xl">
        <div className="text-7xl mb-4">{'\uD83C\uDF89'}</div>
        <h3 className="text-2xl font-extrabold text-zinc-900 mb-2">Milestone Reached!</h3>
        <p className="text-amber-600 text-lg font-bold">{milestone.percent}% Complete</p>
        <p className="text-zinc-500 text-sm mt-2">Keep going!</p>
      </div>
    </div>
  );
}

const EDUCATION_LEVELS = [
  'Class 8 or below',
  'Class 9-10',
  'Class 11-12',
  'College / Undergraduate',
  'Graduate / Postgraduate',
];

function GenerateForm({ onGenerate, loading }) {
  const [careerGoal, setCareerGoal] = useState('');
  const [educationLevel, setEducationLevel] = useState('');
  const [stream, setStream] = useState('');
  const [interests, setInterests] = useState('');
  const [timeline, setTimeline] = useState('moderate');
  const [budget, setBudget] = useState('medium');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const filteredSuggestions = useMemo(() => {
    const q = careerGoal.trim().toLowerCase();
    if (!q) return CAREER_OPTIONS.slice(0, 8);
    return CAREER_OPTIONS.filter((c) => c.toLowerCase().includes(q)).slice(0, 8);
  }, [careerGoal]);

  const handleSubmit = () => {
    const goal = careerGoal.trim();
    if (!goal) { toast.error('Please enter what you want to become'); return; }
    if (!educationLevel) { toast.error('Please select your current class / education level'); return; }
    onGenerate({
      careerGoal: goal,
      educationLevel,
      stream: stream.trim(),
      specificInterests: interests.trim(),
      timeline,
      budget,
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <BackButton to="/dashboard" label="Back to Dashboard" />
      <div className="relative bg-gradient-to-br from-emerald-50 via-white to-teal-50 border border-emerald-200/80 rounded-3xl p-8 lg:p-12 text-zinc-900 overflow-hidden shadow-xs">
        <Particles count={25} />
        <div className="relative z-10 text-center">
          <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center text-5xl mx-auto mb-6 border border-emerald-200 shadow-xs">{'\uD83C\uDFD7\uFE0F'}</div>
          <h1 className="text-3xl lg:text-5xl font-extrabold mb-3 tracking-tight text-zinc-900">Create Your Roadmap</h1>
          <p className="text-zinc-600 text-lg max-w-xl mx-auto">
            Apni <span className="text-zinc-900 font-bold">information</span> aur <span className="text-zinc-900 font-bold">career goal</span> batayein — hum aapke liye step-by-step roadmap bana denge.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-zinc-200 p-8 lg:p-10 space-y-6 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-zinc-900 mb-1">Your Information &amp; Career Goal</h2>
          <p className="text-sm text-zinc-500">Apni class, subjects aur aap kya banna chahte hain wo bharein — roadmap turant ban jayega.</p>
        </div>

        {/* 1. Current Class / Education Level */}
        <div>
          <label className="text-sm text-zinc-600 font-semibold mb-2 block">Current Class / Education Level *</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {EDUCATION_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setEducationLevel(lvl)}
                className={`px-3.5 py-2.5 rounded-xl border-2 text-left text-xs font-semibold transition-all ${
                  educationLevel === lvl
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : 'border-zinc-200 bg-zinc-50/70 text-zinc-700 hover:border-zinc-300'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Stream / Subjects & Interests */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-zinc-600 font-semibold mb-1.5 block">Current Stream / Subjects</label>
            <input
              type="text"
              value={stream}
              onChange={(e) => setStream(e.target.value)}
              placeholder="e.g. Science (PCM), Commerce, Arts, Maths..."
              className="w-full bg-zinc-50/70 focus:bg-white border border-zinc-200 rounded-xl px-4 py-3 text-sm text-zinc-900 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-sm text-zinc-600 font-semibold mb-1.5 block">Your Interests / Strengths</label>
            <input
              type="text"
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              placeholder="e.g. Coding, Biology, Drawing, Teaching..."
              className="w-full bg-zinc-50/70 focus:bg-white border border-zinc-200 rounded-xl px-4 py-3 text-sm text-zinc-900 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* 3. What do you want to become? (Free text + Quick Suggestions) */}
        <div className="relative">
          <label className="text-sm text-zinc-600 font-semibold mb-1.5 block">Aap Kya Banna Chahte Hain? (Career Goal) *</label>
          <input
            type="text"
            value={careerGoal}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
            onChange={(e) => { setCareerGoal(e.target.value); setShowSuggestions(true); }}
            placeholder="Type any goal (e.g. Software Engineer, IAS Officer, Doctor, Pilot...)"
            className="w-full bg-zinc-50/70 focus:bg-white border border-zinc-200 rounded-xl px-4 py-3 text-sm text-zinc-900 placeholder-zinc-400 focus:border-emerald-500 focus:outline-none"
          />
          {showSuggestions && filteredSuggestions.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {filteredSuggestions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onMouseDown={(e) => { e.preventDefault(); setCareerGoal(opt); setShowSuggestions(false); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                    careerGoal === opt
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-zinc-100 text-zinc-700 border-zinc-200 hover:bg-zinc-200 hover:text-zinc-900'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="text-sm text-zinc-600 font-semibold mb-3 block">Timeline</label>
          <div className="grid grid-cols-3 gap-3">
            {[{ v: 'fast', l: 'Fast', d: 'Intense, shorter durations' }, { v: 'moderate', l: 'Moderate', d: 'Balanced pace (Recommended)' }, { v: 'relaxed', l: 'Relaxed', d: 'More time, deeper learning' }].map(t => (
              <button key={t.v} type="button" onClick={() => setTimeline(t.v)}
                className={`p-4 rounded-xl border-2 text-left transition-all ${timeline === t.v ? 'border-emerald-600 bg-emerald-50' : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-300'}`}>
                <span className={`block font-bold text-sm ${timeline === t.v ? 'text-emerald-900' : 'text-zinc-800'}`}>{t.l}</span>
                <span className="block text-[11px] text-zinc-500 mt-1">{t.d}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-sm text-zinc-600 font-semibold mb-3 block">Budget</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[{ v: 'low', l: 'Low', i: 'Free resources' }, { v: 'medium', l: 'Medium', i: 'Mix free + paid' }, { v: 'high', l: 'High', i: 'Premium courses' }, { v: 'very_high', l: 'Very High', i: 'No limits' }].map(b => (
              <button key={b.v} type="button" onClick={() => setBudget(b.v)}
                className={`p-3 rounded-xl border-2 text-center transition-all ${budget === b.v ? 'border-emerald-600 bg-emerald-50' : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-300'}`}>
                <span className={`block font-bold text-xs ${budget === b.v ? 'text-emerald-900' : 'text-zinc-800'}`}>{b.l}</span>
                <span className="block text-[10px] text-zinc-500 mt-0.5">{b.i}</span>
              </button>
            ))}
          </div>
        </div>

        <button onClick={handleSubmit} disabled={loading || !careerGoal.trim() || !educationLevel}
          className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-8 py-4 rounded-2xl font-bold text-base hover:from-emerald-700 hover:to-teal-700 disabled:opacity-40 transition-all shadow-sm flex items-center justify-center gap-3">
          {loading ? (
            <>
              <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
              Generating Your Roadmap...
            </>
          ) : (
            <>{'\uD83D\uDE80'} Generate My Roadmap</>
          )}
        </button>
      </div>
    </div>
  );
}
function EditMode({ roadmap, onSave, onCancel, onDelete }) {
  const [editNodes, setEditNodes] = useState(JSON.parse(JSON.stringify(roadmap.nodes || [])));
  const [editTitle, setEditTitle] = useState(roadmap.title || '');
  const [editDesc, setEditDesc] = useState(roadmap.description || '');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const updateNode = (idx, field, val) => {
    setEditNodes(prev => { const n = [...prev]; n[idx] = { ...n[idx], [field]: val }; return n; });
  };

  const removeNode = (idx) => {
    setEditNodes(prev => prev.filter((_, i) => i !== idx));
  };

  const addNode = () => {
    setEditNodes(prev => [...prev, {
      title: 'New Step', description: '', type: 'general', category: 'learning',
      status: 'pending', progress: 0, difficulty: 'medium', estimatedDuration: '',
      resources: [], tips: '', whyThis: '', order: prev.length + 1,
    }]);
  };

  const moveNode = (idx, dir) => {
    setEditNodes(prev => {
      const n = [...prev];
      const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= n.length) return n;
      [n[idx], n[newIdx]] = [n[newIdx], n[idx]];
      return n;
    });
  };

  const handleSave = async () => {
    if (!editNodes.length) { toast.error('Add at least one step'); return; }
    setSaving(true);
    try {
      await onSave({ title: editTitle, description: editDesc, nodes: editNodes });
    } finally { setSaving(false); }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {confirmDelete && <DeleteModal onConfirm={() => { setConfirmDelete(false); onDelete(); }} onCancel={() => setConfirmDelete(false)} />}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-xl font-extrabold text-zinc-900">Edit Roadmap</h2>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setConfirmDelete(true)}
            className="bg-red-50 text-red-700 px-4 py-2 rounded-xl text-sm font-bold hover:bg-red-100 border border-red-200">
            {'\uD83D\uDDD1\uFE0F'} Delete Roadmap
          </button>
          <button onClick={onCancel} className="bg-zinc-100 text-zinc-700 px-4 py-2 rounded-xl text-sm font-bold hover:bg-zinc-200 border border-zinc-200">Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="bg-emerald-600 text-white px-5 py-2 rounded-xl text-sm font-bold hover:bg-emerald-700 disabled:opacity-50">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-zinc-200 p-6 space-y-4 shadow-xs">
        <div>
          <label className="text-sm text-zinc-600 font-semibold mb-1 block">Roadmap Title</label>
          <input value={editTitle} onChange={e => setEditTitle(e.target.value)}
            className="w-full bg-zinc-50/70 focus:bg-white border border-zinc-200 rounded-xl px-4 py-3 text-zinc-900 text-sm focus:outline-none focus:border-emerald-500" />
        </div>
        <div>
          <label className="text-sm text-zinc-600 font-semibold mb-1 block">Description</label>
          <input value={editDesc} onChange={e => setEditDesc(e.target.value)}
            className="w-full bg-zinc-50/70 focus:bg-white border border-zinc-200 rounded-xl px-4 py-3 text-zinc-900 text-sm focus:outline-none focus:border-emerald-500" />
        </div>
      </div>

      <div className="space-y-4">
        {editNodes.map((node, idx) => (
          <div key={idx} className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-zinc-500">Step {idx + 1}</span>
              <div className="flex gap-1">
                <button onClick={() => moveNode(idx, -1)} disabled={idx === 0}
                  className="p-1.5 rounded-lg bg-zinc-100 text-zinc-600 hover:bg-zinc-200 disabled:opacity-30 text-xs">{'\u2191'}</button>
                <button onClick={() => moveNode(idx, 1)} disabled={idx === editNodes.length - 1}
                  className="p-1.5 rounded-lg bg-zinc-100 text-zinc-600 hover:bg-zinc-200 disabled:opacity-30 text-xs">{'\u2193'}</button>
                <button onClick={() => removeNode(idx)}
                  className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 text-xs">{'\u2715'}</button>
              </div>
            </div>
            <input value={node.title} onChange={e => updateNode(idx, 'title', e.target.value)} placeholder="Step title"
              className="w-full bg-zinc-50/70 focus:bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-zinc-900 text-sm focus:outline-none focus:border-emerald-500" />
            <textarea value={node.description} onChange={e => updateNode(idx, 'description', e.target.value)} placeholder="Description"
              rows={2} className="w-full bg-zinc-50/70 focus:bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-zinc-900 text-sm focus:outline-none focus:border-emerald-500 resize-none" />
            <div className="grid grid-cols-3 gap-3">
              <select value={node.difficulty} onChange={e => updateNode(idx, 'difficulty', e.target.value)}
                className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-zinc-900 text-xs focus:outline-none">
                <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
              </select>
              <select value={node.category} onChange={e => updateNode(idx, 'category', e.target.value)}
                className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-zinc-900 text-xs focus:outline-none">
                <option value="learning">Learning</option><option value="project">Project</option><option value="practice">Practice</option>
                <option value="interview">Interview</option><option value="application">Application</option>
              </select>
              <input value={node.estimatedDuration} onChange={e => updateNode(idx, 'estimatedDuration', e.target.value)} placeholder="Duration"
                className="bg-zinc-50/70 border border-zinc-200 rounded-xl px-3 py-2 text-zinc-900 text-xs focus:outline-none" />
            </div>
            <input value={node.tips || ''} onChange={e => updateNode(idx, 'tips', e.target.value)} placeholder="Pro tips"
              className="w-full bg-zinc-50/70 focus:bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-zinc-900 text-xs focus:outline-none focus:border-emerald-500" />
          </div>
        ))}
      </div>

      <button onClick={addNode}
        className="w-full py-3 border-2 border-dashed border-zinc-300 rounded-2xl text-zinc-600 text-sm font-bold hover:border-emerald-500 hover:text-emerald-700 transition-all">
        + Add New Step
      </button>

      <div className="flex gap-3">
        <button onClick={onCancel} className="flex-1 bg-zinc-100 text-zinc-700 px-6 py-3 rounded-xl font-bold text-sm hover:bg-zinc-200 border border-zinc-200">Cancel</button>
        <button onClick={handleSave} disabled={saving}
          className="flex-1 bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-emerald-700 disabled:opacity-50">
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
}

function DeleteModal({ onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 backdrop-blur-xs">
      <div className="bg-white border border-zinc-200 rounded-3xl p-8 max-w-md mx-4 text-center shadow-2xl">
        <div className="text-5xl mb-4">{'\uD83D\uDDD1\uFE0F'}</div>
        <h3 className="text-xl font-extrabold text-zinc-900 mb-2">Delete Roadmap?</h3>
        <p className="text-zinc-600 text-sm mb-6">Your roadmap and all its progress will be permanently deleted. After that you can create a fresh new roadmap from the form. This cannot be undone.</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 bg-zinc-100 text-zinc-700 px-5 py-3 rounded-xl font-bold text-sm hover:bg-zinc-200 border border-zinc-200">Cancel</button>
          <button onClick={onConfirm} className="flex-1 bg-red-600 text-white px-5 py-3 rounded-xl font-bold text-sm hover:bg-red-700">Yes, Delete</button>
        </div>
      </div>
    </div>
  );
}
export default function RoadmapPage() {
  const { t } = useLanguage();
  const [roadmap, setRoadmap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [view, setView] = useState('loading');
  const [editMode, setEditMode] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showMilestone, setShowMilestone] = useState(null);
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState({});

  // Backend response envelope { success, data: { roadmap } } se asli roadmap nikalo
  // (pehle yahi unwrap nahi tha — isliye steps 0 dikhte the)
  const pickRoadmap = (res) => res?.data?.data?.roadmap || res?.data?.roadmap || null;

  const loadRoadmap = useCallback(async () => {
    setLoading(true);
    try {
      const res = await roadmapAPI.get();
      const rm = pickRoadmap(res);
      if (rm && rm._id) {
        setRoadmap(rm);
        setView('roadmap');
      } else {
        setRoadmap(null);
        setView('form');
      }
    } catch (err) {
      if (err.response && err.response.status === 404) {
        setRoadmap(null);
        setView('form');
      } else {
        toast.error('Failed to load roadmap');
        setView('form');
      }
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadRoadmap(); }, [loadRoadmap]);

  const handleGenerate = async (data) => {
    setGenerating(true);
    try {
      const res = await roadmapAPI.generate(data);
      const rm = pickRoadmap(res);
      if (!rm) throw new Error('empty roadmap');
      setRoadmap(rm);
      setView('roadmap');
      toast.success('Roadmap generated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate roadmap');
    } finally { setGenerating(false); }
  };

  const handleSaveEdit = async (data) => {
    try {
      const res = await roadmapAPI.update(data);
      const rm = pickRoadmap(res);
      if (rm) setRoadmap(rm);
      setEditMode(false);
      toast.success('Roadmap updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update roadmap');
    }
  };

  const handleDelete = async () => {
    try {
      await roadmapAPI.delete();
      setRoadmap(null);
      setEditMode(false);
      setView('form');
      setShowDelete(false);
      toast.success('Roadmap deleted');
    } catch (err) {
      toast.error('Failed to delete roadmap');
    }
  };

  const toggleExpand = (idx) => {
    setExpanded(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const nodes = roadmap?.nodes || [];
  const filteredNodes = filter === 'all' ? nodes : nodes.filter(n => n.status === filter);
  const completedCount = nodes.filter(n => n.status === 'completed').length;
  const progressPercent = nodes.length ? Math.round((completedCount / nodes.length) * 100) : 0;

  const handleStatusToggle = async (idx, newStatus) => {
    const newNodes = [...nodes];
    newNodes[idx] = { ...newNodes[idx], status: newStatus };
    const updatedRoadmap = { ...roadmap, nodes: newNodes };
    setRoadmap(updatedRoadmap);
    const newCompleted = newNodes.filter(n => n.status === 'completed').length;
    const newPercent = newNodes.length ? Math.round((newCompleted / newNodes.length) * 100) : 0;
    if (newStatus === 'completed') {
      if (newPercent >= 25 && (newCompleted === 1 || newPercent === 25)) {
        setShowMilestone({ percent: 25 });
        setTimeout(() => setShowMilestone(null), 3000);
      } else if (newPercent >= 50 && (newPercent === 50)) {
        setShowMilestone({ percent: 50 });
        setTimeout(() => setShowMilestone(null), 3000);
      } else if (newPercent >= 75 && (newPercent === 75)) {
        setShowMilestone({ percent: 75 });
        setTimeout(() => setShowMilestone(null), 3000);
      } else if (newPercent >= 100) {
        setShowMilestone({ percent: 100 });
        setTimeout(() => setShowMilestone(null), 3000);
      }
    }
    try {
      await roadmapAPI.updateNode(newNodes[idx]._id || idx, { status: newStatus });
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  if (view === 'loading') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-zinc-600 text-sm">{t('loading')}</p>
        </div>
      </div>
    );
  }

  if (view === 'form') {
    return (
      <div className="min-h-screen bg-white py-8 px-4">
        <GenerateForm onGenerate={handleGenerate} loading={generating} />
      </div>
    );
  }

  if (editMode) {
    return (
      <div className="min-h-screen bg-white py-8 px-4">
        <EditMode roadmap={roadmap} onSave={handleSaveEdit} onCancel={() => setEditMode(false)} onDelete={handleDelete} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white py-8 px-4 relative text-zinc-900">
      <style>{`
        @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes fadeSlideIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes bounce-in { 0% { transform: scale(0.5); opacity: 0; } 60% { transform: scale(1.1); } 100% { transform: scale(1); opacity: 1; } }
        @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        .animate-bounce-in { animation: bounce-in 0.5s ease-out; }
        .animate-fade-slide-in { animation: fadeSlideIn 0.3s ease-out; }
      `}</style>
      {showMilestone && <MilestonePopup milestone={showMilestone} />}
      {showDelete && <DeleteModal onConfirm={handleDelete} onCancel={() => setShowDelete(false)} />}
      <div className="max-w-4xl mx-auto space-y-6">
        <BackButton to="/dashboard" label="Back to Dashboard" />

        <div className="relative bg-gradient-to-br from-emerald-50 via-white to-teal-50 border border-emerald-200/80 rounded-3xl p-8 lg:p-12 text-zinc-900 overflow-hidden shadow-xs">
          <Particles count={20} />
          <div className="absolute inset-0 opacity-40 pointer-events-none">
            <div className="absolute -top-20 -right-20 w-80 h-80 bg-emerald-200/50 rounded-full blur-3xl" />
            <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-teal-200/50 rounded-full blur-3xl" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h1 className="text-3xl lg:text-4xl font-extrabold mb-2 tracking-tight text-zinc-900">{roadmap?.title || 'Your Roadmap'}</h1>
                <p className="text-zinc-600 text-sm max-w-lg">{roadmap?.description || 'Your personalized career roadmap'}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setEditMode(true)}
                  className="bg-white border border-zinc-200 text-zinc-700 px-4 py-2 rounded-xl text-sm font-bold hover:bg-zinc-50 hover:text-zinc-900 transition-all shadow-xs">
                  {'\u2699\uFE0F'} Edit
                </button>
                <button onClick={() => setShowDelete(true)}
                  className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-xl text-sm font-bold hover:bg-red-100 transition-all">
                  {'\uD83D\uDDD1\uFE0F'} Delete
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 text-center shadow-xs">
            <div className="text-3xl font-extrabold text-zinc-900"><CountUp target={nodes.length} /></div>
            <div className="text-xs text-zinc-500 mt-1">Total Steps</div>
          </div>
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 text-center shadow-xs">
            <div className="text-3xl font-extrabold text-emerald-600"><CountUp target={completedCount} /></div>
            <div className="text-xs text-zinc-500 mt-1">Completed</div>
          </div>
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 text-center shadow-xs">
            <div className="text-3xl font-extrabold text-teal-600"><CountUp target={progressPercent} suffix="%" /></div>
            <div className="text-xs text-zinc-500 mt-1">Progress</div>
          </div>
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 text-center shadow-xs">
            <div className="text-3xl font-extrabold text-amber-600"><CountUp target={nodes.length - completedCount} /></div>
            <div className="text-xs text-zinc-500 mt-1">Remaining</div>
          </div>
        </div>

        <div className="bg-zinc-50 rounded-2xl border border-zinc-200 p-2 flex gap-2 overflow-x-auto scrollbar-hide">
          {['all', 'pending', 'in_progress', 'completed'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${filter === f ? 'bg-emerald-600 text-white shadow-xs' : 'text-zinc-600 hover:text-zinc-900 hover:bg-white'}`}>
              {f === 'all' ? 'All' : f === 'pending' ? 'Pending' : f === 'in_progress' ? 'In Progress' : 'Completed'}
              <span className="ml-1.5 text-xs opacity-75">
                {f === 'all' ? nodes.length : nodes.filter(n => n.status === f).length}
              </span>
            </button>
          ))}
        </div>

        <div className="w-full bg-zinc-100 rounded-full h-2.5 overflow-hidden border border-zinc-200/70">
          <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500"
            style={{ width: `${progressPercent}%` }} />
        </div>

        <div className="space-y-4">
          {filteredNodes.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-zinc-200">
              <div className="text-5xl mb-4">{'\uD83D\uDCCC'}</div>
              <p className="text-zinc-500 text-sm">No steps found for this filter.</p>
            </div>
          ) : filteredNodes.map((node, fIdx) => {
            const realIdx = nodes.indexOf(node);
            const icon = STEP_ICONS[node.type] || STEP_ICONS.general;
            const isExpanded = expanded[realIdx];
            return (
              <div key={node._id || realIdx}
                className="bg-white rounded-2xl border border-zinc-200 shadow-xs overflow-hidden transition-all animate-fade-slide-in hover:border-zinc-300">
                <div className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-xl shrink-0 border border-emerald-200">
                      {icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-zinc-500">Step {realIdx + 1}</span>
                        {node.difficulty && (
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${DIFFICULTY_badges[node.difficulty] || ''}`}>
                            {node.difficulty}
                          </span>
                        )}
                        {node.estimatedDuration && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-zinc-100 text-zinc-700 border border-zinc-200">
                            {node.estimatedDuration}
                          </span>
                        )}
                      </div>
                      <h3 className="text-zinc-900 font-bold text-sm mt-1">{node.title}</h3>
                      {node.description && !isExpanded && (
                        <p className="text-zinc-600 text-xs mt-1 line-clamp-2 whitespace-pre-line">{node.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => toggleExpand(realIdx)}
                        className="p-1.5 rounded-lg bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900 text-xs transition-colors">
                        {isExpanded ? '\u25B2' : '\u25BC'}
                      </button>
                    </div>
                  </div>
                  {isExpanded && (
                    <div className="mt-4 space-y-3 border-t border-zinc-100 pt-4">
                      {node.description && <p className="text-zinc-700 text-sm whitespace-pre-line">{node.description}</p>}
                      {node.tips && (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                          <p className="text-amber-700 text-xs font-bold mb-1">{'\uD83D\uDCA1'} Pro Tips</p>
                          <p className="text-amber-900/80 text-xs">{node.tips}</p>
                        </div>
                      )}
                      <div className="flex gap-2 flex-wrap">
                        {node.status !== 'completed' && (
                          <button onClick={() => handleStatusToggle(realIdx, 'completed')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 border border-emerald-200 transition-colors">
                            {'\u2714'} Complete
                          </button>
                        )}
                        {node.status !== 'in_progress' && node.status !== 'completed' && (
                          <button onClick={() => handleStatusToggle(realIdx, 'in_progress')}
                            className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-bold hover:bg-amber-100 border border-amber-200 transition-colors">
                            {'\u25B6'} Start
                          </button>
                        )}
                        {node.status !== 'pending' && (
                          <button onClick={() => handleStatusToggle(realIdx, 'pending')}
                            className="px-3 py-1.5 rounded-lg bg-zinc-100 text-zinc-600 text-xs font-bold hover:bg-zinc-200 hover:text-zinc-900 border border-zinc-200 transition-colors">
                            {'\u21BA'} Reset
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}