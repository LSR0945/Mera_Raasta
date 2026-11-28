import { useState, useEffect } from 'react';
import api from '../../api/axios';
import BackButton from '../../components/common/BackButton';

function DetailModal({ item, onClose }) {
  if (!item) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-zinc-900/40 backdrop-blur-xs" />
      <div className="relative bg-white border border-zinc-200 rounded-2xl max-w-lg w-full max-h-[80vh] overflow-y-auto p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-900">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
        <span className="inline-block px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold rounded-full uppercase mb-3">{item.difficulty || item.type || 'Info'}</span>
        <h2 className="text-xl font-bold text-zinc-900 mb-3">{item.title}</h2>
        {item.shortDescription && <p className="text-sm text-zinc-700 mb-3 leading-relaxed">{item.shortDescription}</p>}
        {item.fullDescription && <p className="text-sm text-zinc-600 mb-4 leading-relaxed">{item.fullDescription}</p>}
        {item.company && <p className="text-xs text-zinc-600 mb-1"><span className="font-semibold text-zinc-900">Company:</span> {item.company}</p>}
        {item.duration && <p className="text-xs text-zinc-600 mb-1"><span className="font-semibold text-zinc-900">Duration:</span> {item.duration}</p>}
        {item.stipend && <p className="text-xs text-zinc-600 mb-1"><span className="font-semibold text-zinc-900">Stipend:</span> {item.stipend}</p>}
        {item.salary && <p className="text-xs text-zinc-600 mb-1"><span className="font-semibold text-zinc-900">Salary:</span> {item.salary}</p>}
        {item.requirements && item.requirements.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-semibold text-zinc-900 mb-1">Requirements:</p>
            <ul className="list-disc list-inside text-xs text-zinc-600 space-y-0.5">{item.requirements.map((r, i) => <li key={i}>{r}</li>)}</ul>
          </div>
        )}
        {item.category && <p className="text-xs text-zinc-600 mt-2"><span className="font-semibold text-zinc-900">Category:</span> {item.category}</p>}
      </div>
    </div>
  );
}

export default function CareerReadinessPage() {
  const [tab, setTab] = useState('projects');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    setLoading(true);
    api.get(`/${tab}`)
      .then(({ data }) => setItems(data.data[tab] || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [tab]);

  return (
    <div className="max-w-6xl mx-auto">
      <BackButton to="/dashboard" label="Back to Dashboard" />
      <h1 className="text-2xl font-bold text-zinc-900 mb-6">Career Readiness</h1>

      <div className="flex flex-wrap gap-2 mb-6">
        {[{ key: 'projects', label: 'Projects' }, { key: 'internships', label: 'Internships' }, { key: 'jobs', label: 'Jobs' }, { key: 'interviews', label: 'Interviews' }].map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${tab === t.key ? 'bg-emerald-600 text-white shadow-xs' : 'bg-zinc-100 text-zinc-700 border border-zinc-200 hover:bg-zinc-200/70'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-zinc-500 text-sm">Loading...</div>
      ) : items.length === 0 ? (
        <div className="bg-zinc-50 border border-zinc-200 rounded-2xl text-center py-12 text-zinc-500 text-sm">No items found.</div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item, i) => (
            <div key={item._id || i} className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-xs hover:border-emerald-400 hover:shadow-md transition-all cursor-pointer group"
              onClick={() => setSelected(item)}>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold rounded-full uppercase">{item.difficulty || item.type || 'Info'}</span>
                {item.category && <span className="text-[11px] text-zinc-500">{item.category}</span>}
              </div>
              <h3 className="font-bold text-zinc-900 mb-1 group-hover:text-emerald-700 transition-colors">{item.title}</h3>
              <p className="text-xs text-zinc-600 line-clamp-2 mb-2">{item.shortDescription}</p>
              {item.company && <p className="text-xs text-zinc-500">{item.company}</p>}
              <div className="mt-3 flex items-center gap-1 text-xs text-emerald-700 font-semibold">
                View Details →
              </div>
            </div>
          ))}
        </div>
      )}

      <DetailModal item={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
