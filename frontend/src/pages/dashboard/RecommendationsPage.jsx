import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { careerAPI } from '../../api/career';
import BackButton from '../../components/common/BackButton';
import WhatIfSimulatorCard from '../../components/career/WhatIfSimulatorCard';
import EligibilityCheckerCard from '../../components/career/EligibilityCheckerCard';
import { ESTIMATE_DISCLAIMER_TEXT } from '../../utils/phase2Helpers';

export default function RecommendationsPage() {
  const [recs, setRecs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    careerAPI.getRecommendations()
      .then(({ data }) => setRecs(data.data.recommendation))
      .catch(() => setRecs(null))
      .finally(() => setLoading(false));
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const { data } = await careerAPI.refreshRecommendations();
      setRecs(data.data.recommendation);
      toast.success('Recommendations updated from your profile!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not refresh recommendations');
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-emerald-600" /></div>;

  if (!recs) return (
    <div className="max-w-3xl mx-auto">
      <BackButton to="/dashboard/careers" label="Back to Careers" />
      <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-10 text-center">
        <p className="text-zinc-600 mb-4">Complete your onboarding profile first to generate tailored career recommendations.</p>
        <Link to="/dashboard/onboarding" className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold">
          Start Onboarding →
        </Link>
      </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <BackButton to="/dashboard/careers" label="Back to Careers" />
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-2xl font-bold text-zinc-900">Your Career Recommendations</h1>
        <button onClick={handleRefresh} disabled={refreshing}
          className="px-4 py-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-800 shadow-xs disabled:opacity-50">
          {refreshing ? 'Updating...' : 'Refresh from Profile'}
        </button>
      </div>
      <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-xs text-amber-900">
        <strong>Estimate — not a guarantee:</strong> {ESTIMATE_DISCLAIMER_TEXT}
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        {[recs.planA, recs.planB, recs.planC].filter(Boolean).map((plan, i) => (
          <div key={i} className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs hover:border-emerald-400 hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-3">
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${i === 0 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : i === 1 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-teal-50 text-teal-700 border-teal-200'}`}>
                Plan {String.fromCharCode(65 + i)}
              </span>
              <span className="text-sm font-extrabold text-emerald-700">{plan.fitScores?.overall || 0}% Est. Match</span>
            </div>
            <h3 className="text-base font-bold text-zinc-900 mb-1">{plan.career?.title}</h3>
            <p className="text-xs text-zinc-600 mb-4 leading-relaxed">{plan.reasoning}</p>
            {plan.career?.slug && (
              <Link to={`/dashboard/careers/${plan.career.slug}`} className="text-xs font-semibold text-emerald-700 hover:text-emerald-800">Explore →</Link>
            )}
          </div>
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-6 pt-2">
        <WhatIfSimulatorCard defaultCareer={recs?.planA?.career?.slug || ''} />
        <EligibilityCheckerCard />
      </div>
    </div>
  );
}
