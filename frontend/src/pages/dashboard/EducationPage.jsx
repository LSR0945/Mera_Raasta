import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { educationAPI } from '../../api/education';
import BackButton from '../../components/common/BackButton';

export default function EducationPage() {
  const [tab, setTab] = useState('courses');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const fn = {
      courses: educationAPI.getCourses,
      colleges: educationAPI.getColleges,
      scholarships: educationAPI.getScholarships,
      government: educationAPI.getGovernment,
    }[tab];
    fn()
      .then(({ data }) => {
        const key = tab === 'government' ? 'items' : tab;
        setItems(data.data[key] || []);
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [tab]);

  return (
    <div className="max-w-6xl mx-auto">
      <BackButton to="/dashboard" label="Back to Dashboard" />
      <h1 className="text-2xl font-bold text-zinc-900 mb-6">Education &amp; Opportunities</h1>
      <div className="flex flex-wrap gap-2 mb-6">
        {['courses', 'colleges', 'scholarships', 'government'].map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${tab === t ? 'bg-emerald-600 text-white shadow-xs' : 'bg-zinc-100 text-zinc-700 border border-zinc-200 hover:bg-zinc-200/70'}`}>
            {t}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-200 border-t-emerald-600" /></div>
      ) : items.length === 0 ? (
        <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-10 text-center text-sm text-zinc-500">No items found in this category.</div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item, i) => (
            <Link key={item._id || item.slug || i} to={`/dashboard/education/${tab}/${item.slug}`}
              className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs hover:border-emerald-400 hover:shadow-md transition-all block">
              <h3 className="font-bold text-zinc-900 mb-1.5">{item.title || item.name}</h3>
              <p className="text-xs text-zinc-600 line-clamp-2">{item.shortDescription || item.description}</p>
              <span className="inline-block mt-3 text-xs font-semibold text-emerald-700">View Details →</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
