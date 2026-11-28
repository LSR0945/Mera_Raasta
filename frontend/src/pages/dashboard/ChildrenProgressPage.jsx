import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import BackButton from '../../components/common/BackButton';

export default function ChildrenProgressPage() {
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/parent/children').then(({ data }) => setChildren(data.data.children || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-emerald-600" /></div>;

  return (
    <div className="space-y-6 max-w-[1200px] mx-auto">
      <BackButton to="/dashboard" label="Back to Dashboard" />
      <h1 className="text-2xl font-extrabold text-zinc-900">Progress Reports</h1>

      {children.length === 0 ? (
        <div className="bg-zinc-50 rounded-2xl border border-zinc-200 p-12 text-center">
          <h3 className="text-xl font-bold text-zinc-900 mb-2">No data yet</h3>
          <p className="text-sm text-zinc-600">Add children to see their progress reports</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-xs">
            <h2 className="text-sm font-bold text-zinc-900 mb-4">Overall Summary</h2>
            <div className="grid sm:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-zinc-50 border border-zinc-200 rounded-xl">
                <p className="text-3xl font-extrabold text-zinc-900">{children.length}</p>
                <p className="text-xs text-zinc-500 mt-1">Total Children</p>
              </div>
              <div className="text-center p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                <p className="text-3xl font-extrabold text-emerald-700">{children.length ? Math.round(children.reduce((a, c) => a + (c.progress || 0), 0) / children.length) : 0}%</p>
                <p className="text-xs text-zinc-600 mt-1">Avg Progress</p>
              </div>
              <div className="text-center p-4 bg-teal-50 border border-teal-200 rounded-xl">
                <p className="text-3xl font-extrabold text-teal-700">{children.filter((c) => c.hasRoadmap).length}</p>
                <p className="text-xs text-zinc-600 mt-1">Active Roadmaps</p>
              </div>
              <div className="text-center p-4 bg-amber-50 border border-amber-200 rounded-xl">
                <p className="text-3xl font-extrabold text-amber-700">{children.filter((c) => c.onboardingCompleted).length}</p>
                <p className="text-xs text-zinc-600 mt-1">Onboarding Done</p>
              </div>
            </div>
          </div>

          {children.map((child) => (
            <Link key={child._id} to={`/dashboard/children/${child._id}`} className="bg-white rounded-2xl border border-zinc-200 p-5 flex items-center gap-4 shadow-xs hover:border-emerald-400 hover:shadow-md transition-all">
              <div className="w-12 h-12 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                {child.name?.[0] || '?'}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-zinc-900 truncate">{child.name}</h3>
                <p className="text-xs text-zinc-500">{child.class || 'Class not set'}</p>
              </div>
              <div className="text-right w-48">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-500">Progress</span>
                  <span className="font-bold text-emerald-700">{child.progress || 0}%</span>
                </div>
                <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${child.progress || 0}%` }} />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
