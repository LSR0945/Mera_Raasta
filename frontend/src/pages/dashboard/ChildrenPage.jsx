import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import BackButton from '../../components/common/BackButton';

export default function ChildrenPage() {
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', class: '', interest: '' });
  const [adding, setAdding] = useState(false);

  const load = () => api.get('/parent/children').then(({ data }) => setChildren(data.data.children || [])).catch(() => {});
  useEffect(() => { load().finally(() => setLoading(false)); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setAdding(true);
    try {
      await api.post('/parent/children', form);
      toast.success('Child added!');
      setShowAdd(false);
      setForm({ name: '', email: '', password: '', class: '', interest: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-emerald-600" /></div>;

  return (
    <div className="space-y-6 max-w-[1200px] mx-auto">
      <BackButton to="/dashboard" label="Back to Dashboard" />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-zinc-900">My Children</h1>
        <button onClick={() => setShowAdd(!showAdd)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-xs">
          {showAdd ? 'Cancel' : '+ Add Child'}
        </button>
      </div>

      {showAdd && (
        <div className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-xs">
          <h2 className="text-sm font-bold text-zinc-900 mb-4">Add Child</h2>
          <form onSubmit={handleAdd} className="grid sm:grid-cols-2 gap-4">
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Child's name"
              className="px-4 py-3 border border-zinc-200 bg-zinc-50/70 focus:bg-white text-zinc-900 rounded-xl text-sm focus:border-emerald-500 outline-none placeholder:text-zinc-400" />
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required placeholder="Email"
              className="px-4 py-3 border border-zinc-200 bg-zinc-50/70 focus:bg-white text-zinc-900 rounded-xl text-sm focus:border-emerald-500 outline-none placeholder:text-zinc-400" />
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} placeholder="Password (min 8 chars)"
              className="px-4 py-3 border border-zinc-200 bg-zinc-50/70 focus:bg-white text-zinc-900 rounded-xl text-sm focus:border-emerald-500 outline-none placeholder:text-zinc-400" />
            <input type="text" value={form.class} onChange={(e) => setForm({ ...form, class: e.target.value })} placeholder="Class (e.g. 12th)"
              className="px-4 py-3 border border-zinc-200 bg-zinc-50/70 focus:bg-white text-zinc-900 rounded-xl text-sm focus:border-emerald-500 outline-none placeholder:text-zinc-400" />
            <select value={form.interest} onChange={(e) => setForm({ ...form, interest: e.target.value })}
              className="px-4 py-3 border border-zinc-200 bg-white text-zinc-900 rounded-xl text-sm focus:border-emerald-500 outline-none">
              <option value="">Select interest</option>
              {['Technology', 'Science', 'Business', 'Arts', 'Healthcare', 'Engineering', 'Design', 'Law'].map((i) => <option key={i} value={i}>{i}</option>)}
            </select>
            <button type="submit" disabled={adding} className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl font-bold text-sm disabled:opacity-50">
              {adding ? 'Adding...' : 'Add Child'}
            </button>
          </form>
        </div>
      )}

      {children.length === 0 ? (
        <div className="bg-zinc-50 rounded-2xl border border-zinc-200 p-12 text-center">
          <h3 className="text-xl font-bold text-zinc-900 mb-2">No children added yet</h3>
          <p className="text-sm text-zinc-600 mb-4">Add your children to track their career journey</p>
          <button onClick={() => setShowAdd(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl font-bold text-sm">+ Add First Child</button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {children.map((child) => (
            <Link key={child._id} to={`/dashboard/children/${child._id}`} className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-xs hover:border-emerald-400 hover:shadow-md transition-all">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                  {child.name?.[0] || '?'}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-zinc-900 text-lg truncate">{child.name}</h3>
                  <p className="text-xs text-zinc-500 truncate">{child.class || 'Class not set'} • {child.email}</p>
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-zinc-500">Roadmap Progress</span>
                    <span className="font-bold text-emerald-700">{child.progress || 0}%</span>
                  </div>
                  <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${child.progress || 0}%` }} />
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-500">Interest: <span className="font-medium text-zinc-800">{child.interest || 'Not set'}</span></span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${child.hasRoadmap ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                    {child.hasRoadmap ? 'Active Roadmap' : 'No Roadmap'}
                  </span>
                </div>
                <p className="text-xs text-zinc-500">Last active: {child.lastActive ? new Date(child.lastActive).toLocaleDateString() : 'Never'}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
