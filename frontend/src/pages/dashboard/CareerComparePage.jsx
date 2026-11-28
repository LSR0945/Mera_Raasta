import { useState, useEffect } from 'react';
import { careerAPI } from '../../api/career';
import BackButton from '../../components/common/BackButton';

export default function CareerComparePage() {
  const [careers, setCareers] = useState([]);
  const [selected, setSelected] = useState([]);
  const [result, setResult] = useState(null);

  useEffect(() => {
    careerAPI.getAll().then(({ data }) => setCareers(data.data.careers || [])).catch(() => {});
  }, []);

  const handleCompare = async () => {
    if (selected.length < 2) return;
    const { data } = await careerAPI.compare(selected.join(','));
    setResult(data.data.careers || []);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <BackButton to="/dashboard/careers" label="Back to Careers" />
      <h1 className="text-2xl font-bold text-zinc-900">Compare Careers</h1>
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs">
        <p className="text-sm text-zinc-600 mb-4">Select at least 2 careers to compare side by side</p>
        <div className="flex flex-wrap gap-2 mb-5">
          {careers.map((c) => (
            <button key={c._id} onClick={() => setSelected((prev) => prev.includes(c._id) ? prev.filter((id) => id !== c._id) : [...prev, c._id])}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${selected.includes(c._id) ? 'bg-emerald-600 text-white' : 'bg-zinc-100 text-zinc-700 border border-zinc-200 hover:bg-zinc-200/70'}`}>
              {c.title}
            </button>
          ))}
        </div>
        <button onClick={handleCompare} disabled={selected.length < 2}
          className="bg-emerald-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-emerald-700 disabled:opacity-40 transition-all">
          Compare ({selected.length})
        </button>
      </div>
      {result && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {result.map((c) => (
            <div key={c._id} className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs">
              <p className="text-[11px] font-bold text-emerald-700 uppercase mb-1">{c.category}</p>
              <h3 className="font-bold text-zinc-900 mb-2">{c.title}</h3>
              <p className="text-xs text-zinc-600 leading-relaxed mb-3">{c.description}</p>
              {c.demandLevel && <p className="text-xs text-zinc-700">Demand: <span className="font-semibold text-zinc-900">{c.demandLevel}</span></p>}
              {c.salaryRange?.entry && <p className="text-xs text-zinc-700 mt-1">Entry Salary: <span className="font-semibold text-emerald-700">₹{(c.salaryRange.entry / 100000).toFixed(1)}L</span></p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
