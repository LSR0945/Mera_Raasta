import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api/axios';
import { activityAPI } from '../../api/activity';

const CATEGORY_ICONS = {
  login: { icon: '🔑', color: 'bg-emerald-50 text-emerald-700 border border-emerald-200', label: 'Login' },
  roadmap: { icon: '🗺️', color: 'bg-teal-50 text-teal-700 border border-teal-200', label: 'Roadmap' },
  career: { icon: '💼', color: 'bg-amber-50 text-amber-700 border border-amber-200', label: 'Career' },
  profile: { icon: '👤', color: 'bg-amber-50 text-amber-700 border border-amber-200', label: 'Profile' },
  course: { icon: '📚', color: 'bg-emerald-50 text-emerald-700 border border-emerald-200', label: 'Course' },
  quiz: { icon: '📝', color: 'bg-rose-50 text-rose-700 border border-rose-200', label: 'Quiz' },
  system: { icon: '⚙️', color: 'bg-zinc-100 text-zinc-700 border border-zinc-200', label: 'System' },
};

const timeAgo = (date) => {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

export default function ChildDetailPage() {
  const { childId } = useParams();
  const [child, setChild] = useState(null);
  const [roadmap, setRoadmap] = useState(null);
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [childRes, statsRes, actRes] = await Promise.allSettled([
          api.get(`/parent/children/${childId}`),
          activityAPI.getChildStats(childId),
          activityAPI.getChildActivities(childId, { limit: 50 }),
        ]);
        if (childRes.status === 'fulfilled') {
          const d = childRes.value.data.data;
          setChild(d.child);
          setRoadmap(d.roadmap);
        }
        if (statsRes.status === 'fulfilled') setStats(statsRes.value.data.data);
        if (actRes.status === 'fulfilled') setActivities(actRes.value.data.data.activities || []);
      } catch {} finally { setLoading(false); }
    };
    load();
  }, [childId]);

  const loadActivities = async (cat) => {
    setFilter(cat);
    try {
      const { data } = await activityAPI.getChildActivities(childId, { limit: 50, category: cat || undefined });
      setActivities(data.data.activities || []);
    } catch {}
  };

  if (loading) return <div className="flex justify-center py-20"><div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-emerald-600" /></div>;
  if (!child) return <div className="text-center py-20 text-zinc-500"><p className="mb-3">Child not found</p><Link to="/dashboard" className="text-emerald-700 font-bold">Back to Dashboard</Link></div>;

  return (
    <div className="space-y-6 max-w-[1200px] mx-auto">
      <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-700 hover:text-zinc-900 px-3.5 py-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 shadow-xs">
        ← Back to Dashboard
      </Link>

      <div className="bg-gradient-to-br from-emerald-50 via-white to-teal-50 border border-emerald-200/80 rounded-3xl p-8 text-zinc-900 shadow-xs">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="w-20 h-20 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-3xl flex items-center justify-center text-3xl font-extrabold text-white shadow-sm">
            {child.name?.[0] || '?'}
          </div>
          <div className="text-center sm:text-left flex-1">
            <h1 className="text-3xl font-extrabold text-zinc-900">{child.name}</h1>
            <p className="text-zinc-600 text-sm mt-1">{child.email}</p>
            <div className="flex items-center gap-2 mt-2 justify-center sm:justify-start flex-wrap">
              {child.class && <span className="bg-white border border-zinc-200 text-zinc-800 text-xs font-bold px-3 py-1 rounded-full">{child.class}</span>}
              {child.lastLogin && <span className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full">Last active: {timeAgo(child.lastLogin)}</span>}
              {child.createdAt && <span className="bg-zinc-100 text-zinc-600 text-xs font-bold px-3 py-1 rounded-full">Joined: {new Date(child.createdAt).toLocaleDateString('en-IN')}</span>}
            </div>
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Actions', value: stats?.totalActions || 0, accent: 'text-zinc-900' },
          { label: 'Today', value: stats?.todayActions || 0, accent: 'text-emerald-700' },
          { label: 'This Week', value: stats?.weekActions || 0, accent: 'text-teal-700' },
          { label: 'Progress', value: `${roadmap?.overallProgress || 0}%`, accent: 'text-amber-600' },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-xs">
            <p className={`text-2xl font-extrabold ${s.accent}`}>{s.value}</p>
            <p className="text-xs text-zinc-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {roadmap && (
        <div className="bg-white rounded-3xl border border-zinc-200 p-6 shadow-xs">
          <h2 className="text-lg font-extrabold text-zinc-900 mb-4">{roadmap.title}</h2>
          <div className="mb-4">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-zinc-500">Overall Progress</span>
              <span className="font-bold text-emerald-700">{roadmap.overallProgress}%</span>
            </div>
            <div className="h-3 bg-zinc-100 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full" style={{ width: `${roadmap.overallProgress}%` }} />
            </div>
          </div>
          <div className="space-y-3">
            {roadmap.nodes?.map((node, i) => (
              <div key={node._id || i} className={`flex items-center gap-4 p-3 rounded-xl border ${node.status === 'completed' ? 'bg-emerald-50 border-emerald-200' : node.status === 'in_progress' ? 'bg-amber-50 border-amber-200' : 'bg-zinc-50 border-zinc-200'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${node.status === 'completed' ? 'bg-emerald-600 text-white' : node.status === 'in_progress' ? 'bg-amber-500 text-white' : 'bg-zinc-200 text-zinc-600'}`}>
                  {node.status === 'completed' ? '✓' : i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-zinc-900">{node.title}</p>
                  <p className="text-xs text-zinc-600 truncate">{node.description}</p>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white border border-zinc-200 text-zinc-700 capitalize">
                  {node.status === 'completed' ? 'Done' : node.status === 'in_progress' ? 'Active' : 'Pending'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-zinc-200 p-6 shadow-xs">
        <h2 className="text-lg font-extrabold text-zinc-900 mb-4">Activity Log</h2>
        <div className="flex gap-2 mb-6 flex-wrap">
          {['', 'login', 'roadmap', 'career', 'profile', 'course', 'quiz'].map((cat) => (
            <button key={cat} onClick={() => loadActivities(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold capitalize transition-all ${filter === cat ? 'bg-emerald-600 text-white' : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'}`}>
              {cat || 'All'}
            </button>
          ))}
        </div>
        {activities.length === 0 ? (
          <p className="text-zinc-500 text-sm text-center py-8">No activity recorded yet</p>
        ) : (
          <div className="space-y-2">
            {activities.map((act, i) => {
              const cat = CATEGORY_ICONS[act.category] || CATEGORY_ICONS.system;
              return (
                <div key={act._id || i} className="flex items-center gap-3 p-3 rounded-xl bg-zinc-50/70 hover:bg-zinc-100/80 transition-colors">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm shrink-0 ${cat.color}`}>{cat.icon}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-zinc-900">{act.action}</p>
                    {act.details && <p className="text-xs text-zinc-500">{typeof act.details === 'object' ? Object.values(act.details).filter(Boolean).join(' • ') : act.details}</p>}
                  </div>
                  <span className="text-[11px] text-zinc-500 shrink-0">{timeAgo(act.createdAt)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
