import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { careerAPI } from '../../api/career';
import BackButton from '../../components/common/BackButton';

export default function CareerDetailPage() {
  const { slug } = useParams();
  const [career, setCareer] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    careerAPI.getBySlug(slug)
      .then(({ data }) => setCareer(data.data.career || null))
      .catch(() => setCareer(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="flex justify-center py-20"><div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-emerald-600" /></div>;
  if (!career) return (
    <div className="max-w-3xl mx-auto">
      <BackButton to="/dashboard/careers" label="Back to Careers" />
      <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-8 text-center text-zinc-500">Career not found.</div>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <BackButton to="/dashboard/careers" label="Back to Careers" />
      <div className="bg-white border border-zinc-200 rounded-2xl p-8 shadow-xs">
        <p className="text-xs font-bold text-emerald-700 uppercase mb-2">{career.category}</p>
        <h1 className="text-3xl font-extrabold text-zinc-900 mb-4">{career.title}</h1>
        <p className="text-zinc-600 leading-relaxed">{career.description}</p>
      </div>
      {career.pros?.length > 0 && (
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs">
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">Pros</h2>
          <ul className="space-y-2">{career.pros.map((p, i) => <li key={i} className="flex items-center gap-2 text-sm text-zinc-700"><span className="text-emerald-600 font-bold">✓</span>{p}</li>)}</ul>
        </div>
      )}
      {career.cons?.length > 0 && (
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs">
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">Cons</h2>
          <ul className="space-y-2">{career.cons.map((c, i) => <li key={i} className="flex items-center gap-2 text-sm text-zinc-700"><span className="text-rose-600 font-bold">✗</span>{c}</li>)}</ul>
        </div>
      )}
      {career.salaryRange && (
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs">
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">Salary Range (India)</h2>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div><span className="text-zinc-500 block">Entry</span><span className="font-bold text-zinc-900">₹{(career.salaryRange.entry / 100000).toFixed(1)}L</span></div>
            <div><span className="text-zinc-500 block">Mid</span><span className="font-bold text-zinc-900">₹{(career.salaryRange.mid / 100000).toFixed(1)}L</span></div>
            <div><span className="text-zinc-500 block">Senior</span><span className="font-bold text-zinc-900">₹{(career.salaryRange.senior / 100000).toFixed(1)}L</span></div>
          </div>
        </div>
      )}
    </div>
  );
}
