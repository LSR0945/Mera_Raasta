import { useState, useEffect, useMemo, useCallback } from 'react';
import { roadmapAPI, nbaAPI } from '../../api/roadmap';
import api from '../../api/axios';
import { useLanguage } from '../../contexts/LanguageContext';
import toast from 'react-hot-toast';
import BackButton from '../../components/common/BackButton';
import RoadmapWizard from '../../components/roadmap/RoadmapWizard';
import RoadmapStagesView from '../../components/roadmap/RoadmapStagesView';
import PlanAlternativesPanel from '../../components/roadmap/PlanAlternativesPanel';
import StudyTimetableView from '../../components/roadmap/StudyTimetableView';
import NextBestActionPanel from '../../components/roadmap/NextBestActionPanel';
import StageTeacherMatcherPanel from '../../components/roadmap/StageTeacherMatcherPanel';
import WhatIfSimulatorCard from '../../components/career/WhatIfSimulatorCard';
import EligibilityCheckerCard from '../../components/career/EligibilityCheckerCard';
import { ESTIMATE_DISCLAIMER_TEXT } from '../../utils/phase2Helpers';

const STEP_ICONS = { setup: '\u2699\uFE0F', education: '\uD83D\uDCD6', course: '\uD83C\uDF93', project: '\uD83D\uDD28', skill: '\u26A1', interview: '\uD83C\uDFA4', resume: '\uD83D\uDCC4', internship: '\uD83D\uDCBC', job: '\uD83D\uDE80', practice: '\uD83C\uDFCB\uFE0F', application: '\uD83D\uDCE3', milestone: '\uD83C\uDFC1', profile: '\uD83D\uDC64', general: '\uD83D\uDCCC' };
const DIFFICULTY_badges = { easy: 'bg-emerald-50 text-emerald-700 border border-emerald-200', medium: 'bg-amber-50 text-amber-700 border border-amber-200', hard: 'bg-rose-50 text-rose-700 border border-rose-200' };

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
  const [profile, setProfile] = useState(null);
  const [nba, setNba] = useState(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('loading');
  const [activeTab, setActiveTab] = useState('steps');
  const [showWizardModal, setShowWizardModal] = useState(false);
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
      const [rmRes, profRes, nbaRes] = await Promise.allSettled([
        roadmapAPI.get(),
        api.get('/profile'),
        nbaAPI.get(),
      ]);
      if (profRes.status === 'fulfilled') {
        setProfile(profRes.value?.data?.data?.profile || null);
      }
      if (nbaRes.status === 'fulfilled') {
        setNba(nbaRes.value?.data?.data?.nextBestAction || null);
      }
      if (rmRes.status === 'fulfilled') {
        const rm = pickRoadmap(rmRes.value);
        if (rm && rm._id) {
          setRoadmap(rm);
          setView('roadmap');
        } else {
          setRoadmap(null);
          setView('form');
        }
      } else {
        const err = rmRes.reason;
        if (err?.response?.status === 404) {
          setRoadmap(null);
          setView('form');
        } else {
          toast.error('Failed to load roadmap');
          setView('form');
        }
      }
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadRoadmap(); }, [loadRoadmap]);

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
      const res = await roadmapAPI.updateNode(newNodes[idx]._id || idx, { status: newStatus });
      const syncedRm = pickRoadmap(res);
      if (syncedRm) setRoadmap(syncedRm);
      nbaAPI.get().then(({ data }) => setNba(data?.data?.nextBestAction || null)).catch(() => {});
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const handleWizardComplete = (rm) => {
    setRoadmap(rm);
    setShowWizardModal(false);
    setView('roadmap');
    nbaAPI.get().then(({ data }) => setNba(data?.data?.nextBestAction || null)).catch(() => {});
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
        <div className="max-w-4xl mx-auto space-y-6">
          <BackButton to="/dashboard" label="Back to Dashboard" />
          <RoadmapWizard
            profile={profile}
            mode="create"
            onSuccess={handleWizardComplete}
          />
        </div>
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
      {showWizardModal && (
        <RoadmapWizard
          isModal
          profile={profile}
          existingRoadmap={roadmap}
          mode="regenerate"
          onSuccess={handleWizardComplete}
          onCancel={() => setShowWizardModal(false)}
        />
      )}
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
              <div className="flex gap-2 flex-wrap">
                <button onClick={() => setShowWizardModal(true)}
                  className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-emerald-700 transition-all shadow-xs">
                  {'\u21BB'} Update via Wizard
                </button>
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
            {(roadmap?.isEstimateDisclaimerShown !== false) && (
              <div className="mt-4 bg-amber-50/90 border border-amber-200 rounded-xl px-4 py-2 text-xs text-amber-900">
                <strong>Estimate — not a guarantee:</strong> {roadmap?.disclaimer || ESTIMATE_DISCLAIMER_TEXT}
              </div>
            )}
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

        {/* Phase 2 Unified View Tabs */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-2 flex gap-2 overflow-x-auto scrollbar-hide shadow-xs">
          {[
            { id: 'steps', label: `Steps (${nodes.length})` },
            { id: 'stages', label: `Stages & Syllabus (${roadmap?.stages?.length || 0})` },
            { id: 'teachers', label: 'Stage Teachers & Booking' },
            { id: 'plans', label: 'Plan A / B / C' },
            { id: 'timetable', label: 'Study Timetable' },
            { id: 'nba', label: 'Next Best Action' },
            { id: 'tools', label: 'What-If & Eligibility' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'stages' && <RoadmapStagesView stages={roadmap?.stages || []} />}
        {activeTab === 'teachers' && <StageTeacherMatcherPanel roadmap={roadmap} />}
        {activeTab === 'plans' && (
          <PlanAlternativesPanel planAlternatives={roadmap?.planAlternatives} disclaimer={roadmap?.disclaimer} />
        )}
        {activeTab === 'timetable' && <StudyTimetableView timetable={roadmap?.studyTimetable || []} />}
        {activeTab === 'nba' && <NextBestActionPanel nba={nba} onUpdate={setNba} />}
        {activeTab === 'tools' && (
          <div className="space-y-6">
            <WhatIfSimulatorCard defaultCareer={roadmap?.goalInput?.desiredCareer || ''} />
            <EligibilityCheckerCard />
          </div>
        )}

        {activeTab === 'steps' && (
        <>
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
                      {node.whyThis && (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                          <p className="text-emerald-800 text-xs font-bold mb-0.5">Why Recommended</p>
                          <p className="text-emerald-950 text-xs">{node.whyThis}</p>
                        </div>
                      )}
                      {node.tips && (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                          <p className="text-amber-700 text-xs font-bold mb-1">{'\uD83D\uDCA1'} Pro Tips</p>
                          <p className="text-amber-900/80 text-xs">{node.tips}</p>
                        </div>
                      )}
                      {node.resources?.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {node.resources.map((res, rIdx) => (
                            res.url ? (
                              <a key={rIdx} href={res.url} target="_blank" rel="noreferrer"
                                className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg hover:bg-emerald-100">
                                {res.title} ↗
                              </a>
                            ) : (
                              <span key={rIdx} className="text-xs font-semibold text-zinc-700 bg-zinc-100 border border-zinc-200 px-2.5 py-1 rounded-lg">
                                {res.title}
                              </span>
                            )
                          ))}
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
        </>
        )}
      </div>
    </div>
  );
}