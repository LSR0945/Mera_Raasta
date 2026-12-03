import { useState } from 'react';
import toast from 'react-hot-toast';
import { careerAPI } from '../../api/career';
import { ESTIMATE_DISCLAIMER_TEXT } from '../../utils/phase2Helpers';

export default function EligibilityCheckerCard() {
  const [courseName, setCourseName] = useState('B.Tech Computer Science');
  const [stream, setStream] = useState('');
  const [marksPercentage, setMarksPercentage] = useState('');
  const [category, setCategory] = useState('General');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleCheck = async (e) => {
    e.preventDefault();
    setError('');

    if (marksPercentage !== '') {
      const m = Number(marksPercentage);
      if (!Number.isFinite(m) || m < 0 || m > 100) {
        setError('Marks percentage must be between 0 and 100.');
        return;
      }
    }

    setLoading(true);
    try {
      const payload = {
        courseName: courseName.trim(),
        ...(stream.trim() ? { stream: stream.trim() } : {}),
        ...(marksPercentage !== '' ? { marksPercentage: Number(marksPercentage) } : {}),
        category,
      };
      const { data } = await careerAPI.checkEligibility(payload);
      setResult(data?.data?.eligibility || null);
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not check eligibility';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-6 shadow-xs space-y-4">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-full">
          Eligibility Checker
        </span>
        <h3 className="text-lg font-extrabold text-zinc-900 mt-1.5">Check Course &amp; Entrance Eligibility</h3>
        <p className="text-xs text-zinc-500">
          Checks stream prerequisites (e.g. PCB for MBBS, PCM for B.Tech) &amp; category thresholds.
        </p>
      </div>

      <form onSubmit={handleCheck} className="space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Target Course / Exam</label>
            <input
              type="text"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              placeholder="e.g. MBBS, B.Tech, BCA, LLB, MBA, Diploma"
              className="w-full bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">12th / Qualifying Stream (Optional)</label>
            <select
              value={stream}
              onChange={(e) => setStream(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-sm text-zinc-900 focus:outline-none"
            >
              <option value="">Use profile stream / unspecified</option>
              <option value="PCM">Science (PCM)</option>
              <option value="PCB">Science (PCB)</option>
              <option value="PCMB">Science (PCMB)</option>
              <option value="Commerce">Commerce</option>
              <option value="Arts">Arts / Humanities</option>
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Qualifying Marks % (Optional)</label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={marksPercentage}
              onChange={(e) => setMarksPercentage(e.target.value)}
              placeholder="Uses profile marks if available"
              className="w-full bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-sm text-zinc-900 focus:outline-none"
            >
              <option value="General">General</option>
              <option value="EWS">EWS</option>
              <option value="OBC-NCL">OBC-NCL</option>
              <option value="OBC">OBC</option>
              <option value="SC">SC</option>
              <option value="ST">ST</option>
              <option value="PwBD">PwBD / PwD</option>
            </select>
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
          className="px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 disabled:opacity-50"
        >
          {loading ? 'Checking...' : 'Check Eligibility'}
        </button>
      </form>

      {result && (
        <div
          className={`rounded-2xl border p-4 space-y-2.5 ${
            result.isEligible === true
              ? 'bg-emerald-50/70 border-emerald-200'
              : result.isEligible === null
                ? 'bg-amber-50/70 border-amber-200'
                : 'bg-rose-50/70 border-rose-200'
          }`}
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-sm font-extrabold text-zinc-900">{result.verdict}</span>
            <span className="text-[11px] font-bold bg-white border border-zinc-200 px-2.5 py-0.5 rounded-full text-zinc-700">
              Min Required: {result.minimumRequired}% ({result.category})
            </span>
          </div>
          <p className="text-xs text-zinc-700">{result.criteriaNote}</p>
          {result.relaxations && <p className="text-xs text-teal-800 font-medium">{result.relaxations}</p>}
          {result.missingFields?.length > 0 && (
            <p className="text-xs text-amber-900 font-semibold">
              Missing: {result.missingFields.join(', ')} — enter your marks above for a definitive check.
            </p>
          )}
          <p className="text-[11px] text-zinc-600">
            <strong>Estimate — not a guarantee:</strong> {result.disclaimer || ESTIMATE_DISCLAIMER_TEXT}
          </p>
        </div>
      )}
    </div>
  );
}
