import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { classroomAPI } from '../../api/classroom';
import BackButton from '../../components/common/BackButton';

export default function SafetyReportPage() {
  const [reportedUserId, setReportedUserId] = useState('');
  const [category, setCategory] = useState('safety_concern');
  const [description, setDescription] = useState('');
  const [reports, setReports] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const loadReports = () => {
    classroomAPI.getMyReports()
      .then(({ data }) => setReports(data?.data?.reports || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await classroomAPI.submitReport({ reportedUserId, category, description });
      toast.success('Safety report submitted directly to Super Admin.');
      setReportedUserId('');
      setDescription('');
      loadReports();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <BackButton to="/dashboard" label="Back to Dashboard" />

      <form onSubmit={handleSubmit} className="bg-white border border-zinc-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-0.5 rounded-full">
            Platform Safety &amp; Admin Escalation
          </span>
          <h1 className="text-2xl font-extrabold text-zinc-900 mt-1.5">Report a Safety or Policy Issue</h1>
          <p className="text-xs text-zinc-500">
            Safety reporting and Super Admin communication are always available and never blocked by classroom restrictions.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Reported User ID *</label>
            <input value={reportedUserId} onChange={(e) => setReportedUserId(e.target.value)} required
              placeholder="User ObjectId" className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm">
              <option value="safety_concern">Safety Concern</option>
              <option value="inappropriate_contact">Inappropriate Contact</option>
              <option value="harassment">Harassment</option>
              <option value="academic_misconduct">Academic Misconduct</option>
              <option value="policy_violation">Policy Violation</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-zinc-700 block mb-1">Details (min 10 chars) *</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} required rows={4}
            placeholder="Describe what happened clearly..."
            className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
        </div>

        <button type="submit" disabled={submitting}
          className="px-6 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 disabled:opacity-50">
          {submitting ? 'Submitting...' : 'Submit Safety Report'}
        </button>
      </form>

      <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-3">
        <h2 className="text-base font-extrabold text-zinc-900">My Submitted Reports ({reports.length})</h2>
        {reports.length === 0 ? (
          <p className="text-xs text-zinc-500">No reports submitted.</p>
        ) : (
          <div className="space-y-2">
            {reports.map((r) => (
              <div key={r._id} className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-xs space-y-1">
                <div className="flex justify-between font-bold text-zinc-800">
                  <span>{r.category.replace('_', ' ')} — {r.reportedUser?.name || r.reportedRole}</span>
                  <span className="uppercase text-emerald-700">{r.status}</span>
                </div>
                <p className="text-zinc-600">{r.description}</p>
                {r.resolutionNotes && <p className="text-amber-800">Resolution: {r.resolutionNotes}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
