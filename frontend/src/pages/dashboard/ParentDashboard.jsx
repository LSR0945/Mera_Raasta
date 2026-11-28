import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import api from '../../api/axios';

export default function ParentDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddChild, setShowAddChild] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', class: '', interest: '' });
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    api.get('/parent/stats').then(({ data }) => setStats(data.data.children || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleAddChild = async (e) => {
    e.preventDefault();
    setAdding(true);
    try {
      await api.post('/parent/children', form);
      toast.success('Child added!');
      setShowAddChild(false);
      setForm({ name: '', email: '', password: '', class: '', interest: '' });
      const { data } = await api.get('/parent/stats');
      setStats(data.data.children || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add child');
    } finally {
      setAdding(false);
    }
  };

  const totalChildren = stats.length;
  const totalCompleted = stats.reduce((a, s) => a + (s.roadmap?.completedNodes || 0), 0);
  const totalNodes = stats.reduce((a, s) => a + (s.roadmap?.totalNodes || 0), 0);
  const avgProgress = totalChildren ? Math.round(stats.reduce((a, s) => a + (s.roadmap?.overallProgress || 0), 0) / totalChildren) : 0;
  const activeCount = stats.filter((s) => s.roadmap && s.roadmap.overallProgress > 0).length;

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-emerald-600" />
    </div>
  );

  return (
    <div className="space-y-8 max-w-[1400px]">
      <div className="relative bg-gradient-to-br from-emerald-50 via-white to-teal-50 border border-emerald-200/80 rounded-3xl p-8 lg:p-10 text-zinc-900 overflow-hidden shadow-xs">
        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 bg-emerald-100/80 rounded-full px-4 py-1.5 mb-4 border border-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              <span className="text-xs font-semibold text-emerald-800">Parent Portal</span>
            </div>
            <h1 className="text-3xl lg:text-4xl font-extrabold mb-2 leading-tight text-zinc-900">Welcome back, <span className="text-emerald-700">{user?.name}</span></h1>
            <p className="text-zinc-600 text-sm sm:text-base max-w-lg">Track your children&apos;s career roadmap, completed milestones, and learning activity.</p>
          </div>
          <button onClick={() => setShowAddChild(true)} className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3.5 rounded-2xl font-bold text-sm shadow-sm transition-all">
            + Add Child
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Children', value: totalChildren, accent: 'text-zinc-900' },
          { label: 'Active Learners', value: activeCount, accent: 'text-emerald-700' },
          { label: 'Avg Progress', value: `${avgProgress}%`, accent: 'text-teal-700' },
          { label: 'Steps Done', value: `${totalCompleted}/${totalNodes}`, accent: 'text-amber-600' },
        ].map((stat, i) => (
          <div key={i} className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-xs">
            <p className={`text-3xl font-extrabold mb-1 ${stat.accent}`}>{stat.value}</p>
            <p className="text-sm text-zinc-500">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-3xl border border-zinc-200 p-6 lg:p-8 shadow-xs">
        <div className="mb-6">
          <h2 className="text-xl font-extrabold text-zinc-900">My Children</h2>
          <p className="text-sm text-zinc-500 mt-1">Detailed view of each child&apos;s career progress</p>
        </div>

        {stats.length === 0 ? (
          <div className="text-center py-14">
            <h3 className="text-xl font-extrabold text-zinc-900 mb-2">No children added yet</h3>
            <p className="text-zinc-500 text-sm mb-6 max-w-md mx-auto">Add your children to track their career development and monitor their roadmap progress.</p>
            <button onClick={() => setShowAddChild(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-2xl font-bold text-sm transition-all shadow-sm">
              + Add Your First Child
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {stats.map((s, i) => (
              <Link key={s.child.id || i} to={`/dashboard/children/${s.child.id}`} className="block group border border-zinc-200 bg-zinc-50/50 rounded-2xl p-5 hover:border-emerald-400 hover:bg-white hover:shadow-sm transition-all">
                <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="w-14 h-14 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-2xl flex items-center justify-center text-white font-bold text-xl shrink-0">
                      {s.child.name?.[0] || '?'}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-zinc-900 text-lg truncate">{s.child.name}</h3>
                      <p className="text-xs text-zinc-500 truncate">{s.child.email}</p>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        {s.child.class && <span className="text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200 px-2.5 py-0.5 rounded-full">{s.child.class}</span>}
                        {s.child.lastLogin && <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">Active</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    {s.roadmap ? (
                      <>
                        <div className="text-center">
                          <p className="text-2xl font-extrabold text-emerald-700">{s.roadmap.overallProgress || 0}%</p>
                          <p className="text-[11px] text-zinc-500">Progress</p>
                        </div>
                        <div className="space-y-1 text-xs text-zinc-600 min-w-[150px]">
                          <p>Completed: <b className="text-zinc-900">{s.roadmap.completedNodes}</b></p>
                          <p>In Progress: <b className="text-zinc-900">{s.roadmap.inProgressNodes}</b></p>
                          <p className="text-[11px] text-zinc-500 truncate">{s.roadmap.title}</p>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs font-semibold text-zinc-500">No Roadmap Yet</p>
                    )}
                  </div>
                </div>

                {s.profile && (
                  <div className="mt-4 pt-3 border-t border-zinc-200 flex flex-wrap gap-2">
                    {s.profile.educationLevel && <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">{s.profile.educationLevel}</span>}
                    {s.profile.interests?.slice(0, 3).map((int, j) => (
                      <span key={j} className="text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 rounded-full">{int}</span>
                    ))}
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>

      {showAddChild && (
        <div className="fixed inset-0 bg-zinc-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={() => setShowAddChild(false)}>
          <div className="bg-white border border-zinc-200 rounded-3xl p-8 w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-extrabold text-zinc-900 mb-6">Add Child</h2>
            <form onSubmit={handleAddChild} className="space-y-4">
              <input type="text" required placeholder="Child's name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-3 border border-zinc-200 bg-zinc-50/70 focus:bg-white rounded-2xl text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 outline-none" />
              <input type="email" required placeholder="Email for child's account" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-4 py-3 border border-zinc-200 bg-zinc-50/70 focus:bg-white rounded-2xl text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 outline-none" />
              <input type="password" required minLength={8} placeholder="Password (min 8 chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-4 py-3 border border-zinc-200 bg-zinc-50/70 focus:bg-white rounded-2xl text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 outline-none" />
              <input type="text" placeholder="Class / Grade (optional)" value={form.class} onChange={(e) => setForm({ ...form, class: e.target.value })}
                className="w-full px-4 py-3 border border-zinc-200 bg-zinc-50/70 focus:bg-white rounded-2xl text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 outline-none" />
              <input type="text" placeholder="Main interest (optional)" value={form.interest} onChange={(e) => setForm({ ...form, interest: e.target.value })}
                className="w-full px-4 py-3 border border-zinc-200 bg-zinc-50/70 focus:bg-white rounded-2xl text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 outline-none" />
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddChild(false)} className="flex-1 py-3 border border-zinc-200 rounded-2xl font-bold text-sm text-zinc-700 hover:bg-zinc-50">Cancel</button>
                <button type="submit" disabled={adding} className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-sm disabled:opacity-50">
                  {adding ? 'Adding...' : 'Add Child'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
