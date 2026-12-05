import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { adminAPI } from '../../api/admin';

export default function AdminFoundationPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadAll = useCallback(async () => {
    if (user?.role !== 'admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [stRes, tRes, logRes] = await Promise.all([
        adminAPI.getFoundationStats(),
        adminAPI.listTeachers(statusFilter ? { verificationStatus: statusFilter } : {}),
        adminAPI.getAuditLogs({ limit: 20 }),
      ]);
      setStats(stRes?.data?.data?.stats || null);
      setTeachers(tRes?.data?.data?.teachers || []);
      setAuditLogs(logRes?.data?.data?.logs || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load Super Admin data');
    } finally {
      setLoading(false);
    }
  }, [user, statusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (user?.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto bg-red-50 border border-red-200 rounded-2xl p-8 text-center">
        <h1 className="text-lg font-extrabold text-red-800">403 — Super Admin Access Required</h1>
        <p className="text-xs text-red-700 mt-1">This panel is strictly isolated to the single platform Super Admin.</p>
      </div>
    );
  }

  const handleInspectTeacher = async (id) => {
    setBusyId(id);
    try {
      const { data } = await adminAPI.getTeacherDetail(id);
      setSelectedTeacher(data?.data || null);
      setRemarks('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to inspect teacher docs');
    } finally {
      setBusyId(null);
    }
  };

  const handleVerifyDecision = async (id, decision) => {
    if (decision === 'rejected' && !remarks.trim()) {
      toast.error('Please enter remarks when rejecting verification.');
      return;
    }
    setBusyId(id);
    try {
      await adminAPI.verifyTeacher(id, { decision, remarks });
      toast.success(`Teacher ${decision === 'verified' ? 'verified' : 'rejected'}!`);
      setSelectedTeacher(null);
      await loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleAccountStatus = async (id, accountStatus) => {
    const reason = remarks.trim() || window.prompt(`Enter reason to mark teacher ${accountStatus}:`);
    if (!reason) return;
    setBusyId(id);
    try {
      await adminAPI.updateTeacherStatus(id, { accountStatus, reason });
      toast.success(`Teacher marked ${accountStatus}`);
      setSelectedTeacher(null);
      await loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-10 h-10 border-4 border-zinc-200 border-t-emerald-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-zinc-900 text-white rounded-3xl p-6 sm:p-8 shadow-xs">
        <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
          System 13 — Single Super Admin Foundation
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-2">Super Admin Verification &amp; Audit Control</h1>
        <p className="text-xs text-zinc-300 mt-1">Real database counts, teacher verification review, and immutable audit logs.</p>
      </div>

      {/* Real DB Stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { l: 'Students', v: stats.users?.students ?? 0 },
            { l: 'Teachers Total', v: stats.teachers?.total ?? 0 },
            { l: 'Verified Teachers', v: stats.teachers?.verified ?? 0 },
            { l: 'Pending Review', v: stats.teachers?.pendingReview ?? 0 },
            { l: 'Audit Logs', v: stats.auditLogsCount ?? 0 },
          ].map((c, i) => (
            <div key={i} className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-xs">
              <p className="text-[11px] font-bold text-zinc-500 uppercase">{c.l}</p>
              <p className="text-2xl font-extrabold text-zinc-900 mt-1">{c.v}</p>
            </div>
          ))}
        </div>
      )}

      {/* Teacher Verification Queue */}
      <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2 className="text-lg font-extrabold text-zinc-900">Teacher Verification &amp; Status Queue</h2>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs font-semibold">
            <option value="">All Statuses</option>
            <option value="pending_review">Pending Review</option>
            <option value="verified">Verified</option>
            <option value="unverified">Unverified</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        {teachers.length === 0 ? (
          <p className="text-xs text-zinc-500 py-6 text-center">No teacher profiles found for this filter.</p>
        ) : (
          <div className="space-y-2.5">
            {teachers.map((t) => (
              <div key={t._id} className="flex flex-wrap items-center justify-between gap-3 bg-zinc-50 border border-zinc-200 rounded-2xl p-4">
                <div>
                  <p className="text-sm font-extrabold text-zinc-900">{t.displayName}</p>
                  <p className="text-xs text-zinc-500">
                    {t.user?.email} • Status: <strong className="uppercase">{t.verificationStatus}</strong> • Account: {t.accountStatus}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyId === t._id}
                  onClick={() => handleInspectTeacher(t._id)}
                  className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800 disabled:opacity-50"
                >
                  Inspect Docs &amp; Decide
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Selected Teacher Verification Modal/Drawer */}
      {selectedTeacher && (
        <div className="bg-white border-2 border-emerald-500 rounded-3xl p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-zinc-900">
              Admin Inspection: {selectedTeacher.teacher?.displayName}
            </h3>
            <button onClick={() => setSelectedTeacher(null)} className="text-xs font-bold text-zinc-500">✕ Close</button>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 text-xs bg-zinc-50 border border-zinc-200 rounded-2xl p-4">
            <div className="space-y-1">
              <p><strong>Qualification:</strong> {selectedTeacher.teacher?.highestQualification || '—'}</p>
              <p><strong>Experience:</strong> {selectedTeacher.teacher?.yearsOfExperience ?? 0} yrs</p>
              <p><strong>Subjects:</strong> {(selectedTeacher.teacher?.subjects || []).map((s) => s.subjectName).join(', ') || '—'}</p>
            </div>
            <div className="space-y-1">
              <p><strong>Private Phone:</strong> {selectedTeacher.verification?.personalPhone || 'Not submitted'}</p>
              <p><strong>ID Proof:</strong> {selectedTeacher.verification?.idProofType || '—'} ({selectedTeacher.verification?.idProofLast4 || '—'})</p>
              <p><strong>ID Doc URL:</strong> {selectedTeacher.verification?.idProofDocumentUrl || '—'}</p>
            </div>
          </div>

          <input
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Admin remarks / reason (required for reject or suspend)"
            className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm"
          />

          <div className="flex flex-wrap gap-2">
            <button onClick={() => handleVerifyDecision(selectedTeacher.teacher._id, 'verified')}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
              ✓ Approve &amp; Verify
            </button>
            <button onClick={() => handleVerifyDecision(selectedTeacher.teacher._id, 'rejected')}
              className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700">
              Reject Verification
            </button>
            {selectedTeacher.teacher?.accountStatus === 'active' ? (
              <button onClick={() => handleAccountStatus(selectedTeacher.teacher._id, 'suspended')}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700">
                Suspend Teacher
              </button>
            ) : (
              <button onClick={() => handleAccountStatus(selectedTeacher.teacher._id, 'active')}
                className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700">
                Reactivate Teacher
              </button>
            )}
          </div>
        </div>
      )}

      {/* Immutable Audit Logs */}
      <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-3">
        <h2 className="text-lg font-extrabold text-zinc-900">Immutable Admin Audit Logs</h2>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-zinc-500">No audit entries recorded yet.</p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log._id} className="bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-xs flex flex-wrap justify-between gap-2">
                <div>
                  <strong className="text-zinc-900">{log.action}</strong>{' '}
                  <span className="text-zinc-500">({log.outcome})</span> — {log.actor?.email || log.actorRole}
                </div>
                <span className="text-zinc-400">{new Date(log.timestamp).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
