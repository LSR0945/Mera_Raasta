import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { careerAPI } from '../../api/career';
import BackButton from '../../components/common/BackButton';

export default function CareerListPage() {
  const [careers, setCareers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    careerAPI.getAll()
      .then(({ data }) => setCareers(data.data.careers || []))
      .catch(() => setCareers([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-emerald-600" /></div>;

  return (
    <div className="max-w-6xl mx-auto">
      <BackButton to="/dashboard" label="Back to Dashboard" />
      <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
        <h1 className="text-2xl font-bold text-zinc-900">Explore Careers</h1>
        <Link to="/dashboard/careers/compare" className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-xs font-semibold text-zinc-800">
          Compare Careers →
        </Link>
      </div>
      {careers.length === 0 ? (
        <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-10 text-center text-sm text-zinc-500">No careers available yet.</div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {careers.map((c) => (
            <Link key={c._id} to={`/dashboard/careers/${c.slug}`} className="bg-white border border-zinc-200/90 rounded-2xl p-5 shadow-xs hover:border-emerald-400 hover:shadow-md transition-all block">
              <p className="text-xs font-bold text-emerald-700 uppercase mb-2">{c.category}</p>
              <h3 className="text-base font-bold text-zinc-900 mb-1">{c.title}</h3>
              <p className="text-xs text-zinc-600 line-clamp-2">{c.shortDescription}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
