import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { educationAPI } from '../../api/education';
import BackButton from '../../components/common/BackButton';

export default function EducationDetailPage() {
  const { type, slug } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fn = {
      courses: educationAPI.getCourseBySlug,
      colleges: educationAPI.getCollegeBySlug,
      scholarships: educationAPI.getScholarshipBySlug,
      government: educationAPI.getGovernmentBySlug,
    }[type];
    if (!fn) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fn(slug)
      .then(({ data }) => setItem(data.data.item || data.data.career || null))
      .catch(() => setItem(null))
      .finally(() => setLoading(false));
  }, [type, slug]);

  if (loading) return <div className="flex justify-center py-20"><div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-emerald-600" /></div>;
  if (!item) return (
    <div className="max-w-3xl mx-auto">
      <BackButton to="/dashboard/education" label="Back to Education" />
      <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-8 text-center text-zinc-500">Resource not found.</div>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto">
      <BackButton to="/dashboard/education" label="Back to Education" />
      <div className="bg-white border border-zinc-200 rounded-2xl p-8 shadow-xs">
        <h1 className="text-3xl font-extrabold text-zinc-900 mb-4">{item.title || item.name}</h1>
        <p className="text-zinc-600 mb-6 leading-relaxed">{item.description}</p>
        {item.fee && <p className="text-sm text-zinc-600">Fee: ₹{item.fee.min?.toLocaleString()} - ₹{item.fee.max?.toLocaleString()}</p>}
        {item.eligibility && <p className="text-sm text-zinc-600 mt-2">Eligibility: {item.eligibility}</p>}
        {item.duration && <p className="text-sm text-zinc-600 mt-2">Duration: {item.duration.value} {item.duration.unit}</p>}
      </div>
    </div>
  );
}
