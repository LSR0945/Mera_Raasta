import { useState } from 'react';
import toast from 'react-hot-toast';
import { careerAPI } from '../../api/career';
import { ESTIMATE_DISCLAIMER_TEXT } from '../../utils/phase2Helpers';

export default function WhatIfSimulatorCard({ defaultCareer = '' }) {
  const [targetCareerSlug, setTargetCareerSlug] = useState(defaultCareer);
  const [hypotheticalMarks, setHypotheticalMarks] = useState('');
  const [hypotheticalBudget, setHypotheticalBudget] = useState('medium');
  const [customBudgetInr, setCustomBudgetInr] = useState('');
  const [dailyHours, setDailyHours] = useState('3');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSimulate = async (e) => {
    e.preventDefault();
    setError('');

    if (hypotheticalMarks !== '') {
      const m = Number(hypotheticalMarks);
      if (!Number.isFinite(m) || m < 0 || m > 100) {
        setError('Hypothetical marks must be between 0 and 100.');
        return;
      }
    }

    if (dailyHours !== '') {
      const h = Number(dailyHours);
      if (!Number.isFinite(h) || h < 0.5 || h > 16) {
        setError('Daily study hours must be between 0.5 and 16.');
        return;
      }
    }

    const budgetToSend = customBudgetInr.trim() !== '' ? Number(customBudgetInr) : hypotheticalBudget;
    if (customBudgetInr.trim() !== '' && (!Number.isFinite(budgetToSend) || budgetToSend < 0)) {
      setError('Budget INR must be 0 or higher.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...(targetCareerSlug.trim() ? { targetCareerSlug: targetCareerSlug.trim() } : {}),
        ...(hypotheticalMarks !== '' ? { hypotheticalMarks: Number(hypotheticalMarks) } : {}),
        ...(dailyHours !== '' ? { dailyHours: Number(dailyHours) } : {}),
        hypotheticalBudget: budgetToSend,
      };
      const { data } = await careerAPI.simulate(payload);
      setResult(data?.data?.simulation || null);
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not run What-If simulation';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-6 shadow-xs space-y-4">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
          What-If Simulator
        </span>
        <h3 className="text-lg font-extrabold text-zinc-900 mt-1.5">Simulate Marks, Budget &amp; Study Hours</h3>
        <p className="text-xs text-zinc-500">
          Explore trade-offs like &quot;What if I score 60%?&quot; or &quot;What if my budget is ₹20,000?&quot;
        </p>
      </div>

      <form onSubmit={handleSimulate} className="space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Career / Track</label>
            <input
              type="text"
              value={targetCareerSlug}
              onChange={(e) => setTargetCareerSlug(e.target.value)}
              placeholder="e.g. software-engineer, doctor, BCA"
              className="w-full bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Hypothetical Marks % (0–100)</label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={hypotheticalMarks}
              onChange={(e) => setHypotheticalMarks(e.target.value)}
              placeholder="Uses profile marks if blank"
              className="w-full bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Budget Tier</label>
            <select
              value={hypotheticalBudget}
              onChange={(e) => setHypotheticalBudget(e.target.value)}
              disabled={customBudgetInr.trim() !== ''}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-sm text-zinc-900 focus:outline-none disabled:opacity-50"
            >
              <option value="low">Low (≤ ₹25,000)</option>
              <option value="medium">Medium (≤ ₹1 Lakh)</option>
              <option value="high">High (≤ ₹3 Lakh)</option>
              <option value="very_high">Very High (&gt; ₹3 Lakh)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Or Exact Budget ₹ (Optional)</label>
            <input
              type="number"
              min="0"
              value={customBudgetInr}
              onChange={(e) => setCustomBudgetInr(e.target.value)}
              placeholder="e.g. 20000"
              className="w-full bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Daily Study Hours</label>
            <input
              type="number"
              min="0.5"
              max="16"
              step="0.5"
              value={dailyHours}
              onChange={(e) => setDailyHours(e.target.value)}
              className="w-full bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {error && (
          <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50"
        >
          {loading ? 'Simulating...' : 'Run Simulation'}
        </button>
      </form>

      {result && (
        <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <p className="text-xs font-bold text-emerald-800">{result.targetCareer}</p>
              <p className="text-lg font-extrabold text-zinc-900">
                {result.probabilityScore}% Estimated Readiness ({result.readinessLevel})
              </p>
            </div>
            <span className="text-[11px] font-bold bg-white border border-emerald-200 text-emerald-800 px-2.5 py-1 rounded-full">
              ~{result.estimatedTimelineMonths} months (est.)
            </span>
          </div>

          {result.insights?.length > 0 && (
            <ul className="list-disc list-inside text-xs text-zinc-700 space-y-1">
              {result.insights.map((ins, i) => (
                <li key={i}>{ins}</li>
              ))}
            </ul>
          )}

          <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            <strong>Estimate — not a guarantee:</strong> {result.disclaimer || ESTIMATE_DISCLAIMER_TEXT}
          </p>
        </div>
      )}
    </div>
  );
}
