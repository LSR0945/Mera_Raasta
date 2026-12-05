import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { adminAPI } from '../../api/admin';

export default function AdminFoundationPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('teachers');
  const [stats, setStats] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [relationships, setRelationships] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [demoBookings, setDemoBookings] = useState([]);
  const [shortages, setShortages] = useState([]);
  const [contactLogs, setContactLogs] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadAll = useCallback(async () => {
    if (user?.role !== 'admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [stRes, tRes, relRes, compRes, enrRes, demoRes, shortRes, cLogRes, logRes] = await Promise.all([
        adminAPI.getFoundationStats(),
        adminAPI.listTeachers(statusFilter ? { verificationStatus: statusFilter } : {}),
        adminAPI.listRelationships(),
        adminAPI.listComplaints(),
        adminAPI.listEnrollments(),
        adminAPI.listDemoBookings(),
        adminAPI.getSubjectShortages(),
        adminAPI.getContactAccessLogs(),
        adminAPI.getAuditLogs({ limit: 30 }),
      ]);
      setStats(stRes?.data?.data?.stats || null);
      setTeachers(tRes?.data?.data?.teachers || []);
      setRelationships(relRes?.data?.data?.relationships || []);
      setComplaints(compRes?.data?.data?.complaints || []);
      setEnrollments(enrRes?.data?.data?.enrollments || []);
      setDemoBookings(demoRes?.data?.data?.demoBookings || []);
      setShortages(shortRes?.data?.data?.shortages || []);
      setContactLogs(cLogRes?.data?.data?.logs || []);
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

  const handleResolveComplaint = async (id, resolutionAction) => {
    const notes = resolutionNotes.trim() || window.prompt(`Enter resolution notes for ${resolutionAction}:`);
    if (!notes || notes.length < 5) {
      toast.error('Resolution notes (min 5 chars) required');
      return;
    }
    try {
      await adminAPI.resolveComplaint(id, { resolutionAction, resolutionNotes: notes });
      toast.success('Moderation case resolved');
      setResolutionNotes('');
      await loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not resolve complaint');
    }
  };

  const handleRemoveAssignment = async (assignmentId) => {
    const note = window.prompt('Enter note for removing student from class (history preserved):');
    if (!note) return;
    try {
      await adminAPI.reassignAssignment({ assignmentId, action: 'remove', note });
      toast.success('Assignment removed (student history preserved)');
      await loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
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
          System 13 — Single Super Admin Control
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-2">Super Admin Verification, Moderation &amp; Audit</h1>
        <p className="text-xs text-zinc-300 mt-1">Real DB stats, teacher verification, classroom relationships, moderation queue, and immutable logs.</p>
      </div>

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
          {[
            { l: 'Students', v: stats.users?.students ?? 0 },
            { l: 'Verified Teachers', v: stats.teachers?.verified ?? 0 },
            { l: 'Active Enrollments', v: stats.activeEnrollments ?? 0 },
            { l: 'Pending Enrollments', v: stats.pendingEnrollments ?? 0 },
            { l: 'Subject Waitlist', v: stats.waitingWaitlistCount ?? 0 },
            { l: 'Open Complaints', v: stats.openComplaints ?? 0 },
          ].map((c, i) => (
            <div key={i} className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-xs">
              <p className="text-[10px] font-bold text-zinc-500 uppercase">{c.l}</p>
              <p className="text-2xl font-extrabold text-zinc-900 mt-1">{c.v}</p>
            </div>
          ))}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-2 flex gap-2 overflow-x-auto shadow-xs">
        {[
          { id: 'teachers', label: `Teachers (${teachers.length})` },
          { id: 'enrollments', label: `Enrollments & Demos (${enrollments.length + demoBookings.length})` },
          { id: 'shortages', label: `Subject Shortages (${shortages.length})` },
          { id: 'relationships', label: `Relationships (${relationships.length})` },
          { id: 'complaints', label: `Moderation Queue (${complaints.length})` },
          { id: 'contactLogs', label: `Contact Access Logs (${contactLogs.length})` },
          { id: 'auditLogs', label: `Audit Logs (${auditLogs.length})` },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
              tab === t.id ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-100'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'teachers' && (
        <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-lg font-extrabold text-zinc-900">Teacher Verification Queue</h2>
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
            <p className="text-xs text-zinc-500 py-6 text-center">No teacher profiles found.</p>
          ) : (
            <div className="space-y-2.5">
              {teachers.map((t) => (
                <div key={t._id} className="flex flex-wrap items-center justify-between gap-3 bg-zinc-50 border border-zinc-200 rounded-2xl p-4">
                  <div>
                    <p className="text-sm font-extrabold text-zinc-900">{t.displayName}</p>
                    <p className="text-xs text-zinc-500">{t.user?.email} • Status: <strong className="uppercase">{t.verificationStatus}</strong></p>
                  </div>
                  <button type="button" disabled={busyId === t._id} onClick={() => handleInspectTeacher(t._id)}
                    className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800 disabled:opacity-50">
                    Inspect Docs &amp; Decide
                  </button>
                </div>
              ))}
            </div>
          )}

          {selectedTeacher && (
            <div className="bg-white border-2 border-emerald-500 rounded-3xl p-6 shadow-md space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-zinc-900">Admin Inspection: {selectedTeacher.teacher?.displayName}</h3>
                <button onClick={() => setSelectedTeacher(null)} className="text-xs font-bold text-zinc-500">✕ Close</button>
              </div>
              <div className="grid sm:grid-cols-2 gap-4 text-xs bg-zinc-50 border border-zinc-200 rounded-2xl p-4">
                <div className="space-y-1">
                  <p><strong>Qualification:</strong> {selectedTeacher.teacher?.highestQualification || '—'}</p>
                  <p><strong>Experience:</strong> {selectedTeacher.teacher?.yearsOfExperience ?? 0} yrs</p>
                </div>
                <div className="space-y-1">
                  <p><strong>Private Phone:</strong> {selectedTeacher.verification?.personalPhone || 'Not submitted'}</p>
                  <p><strong>ID Proof:</strong> {selectedTeacher.verification?.idProofType || '—'} ({selectedTeacher.verification?.idProofLast4 || '—'})</p>
                </div>
              </div>
              <input value={remarks} onChange={(e) => setRemarks(e.target.value)}
                placeholder="Admin remarks / reason" className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
              <div className="flex flex-wrap gap-2">
                <button onClick={() => handleVerifyDecision(selectedTeacher.teacher._id, 'verified')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">✓ Approve &amp; Verify</button>
                <button onClick={() => handleVerifyDecision(selectedTeacher.teacher._id, 'rejected')}
                  className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold">Reject</button>
                <button onClick={() => handleAccountStatus(selectedTeacher.teacher._id, selectedTeacher.teacher?.accountStatus === 'active' ? 'suspended' : 'active')}
                  className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold">
                  {selectedTeacher.teacher?.accountStatus === 'active' ? 'Suspend' : 'Reactivate'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'relationships' && (
        <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-3">
          <h2 className="text-lg font-extrabold text-zinc-900">Bidirectional Teacher-Student Relationships</h2>
          {relationships.length === 0 ? (
            <p className="text-xs text-zinc-500">No teacher-student assignments yet.</p>
          ) : (
            <div className="space-y-2.5">
              {relationships.map((r) => (
                <div key={r._id} className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 flex flex-wrap justify-between items-center gap-3 text-xs">
                  <div>
                    <p className="font-extrabold text-zinc-900">
                      {r.teacherProfile?.displayName || 'Teacher'} ↔ {r.student?.name || 'Student'} ({r.subject})
                    </p>
                    <p className="text-zinc-500">
                      Status: <strong className="uppercase">{r.status}</strong> • Minor: {r.isMinor ? 'Yes' : 'No'} • Consent: {r.guardianConsentStatus}
                    </p>
                    {r.removalRequestReason && <p className="text-amber-800 mt-0.5">Request Reason: {r.removalRequestReason}</p>}
                  </div>
                  {r.status !== 'removed' && (
                    <button onClick={() => handleRemoveAssignment(r._id)}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 text-white font-bold">
                      Remove from Class
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'complaints' && (
        <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-4">
          <h2 className="text-lg font-extrabold text-zinc-900">Safety &amp; Moderation Queue</h2>
          <input value={resolutionNotes} onChange={(e) => setResolutionNotes(e.target.value)}
            placeholder="Resolution notes (min 5 chars) before resolving..." className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2 text-xs" />
          {complaints.length === 0 ? (
            <p className="text-xs text-zinc-500">No moderation complaints filed.</p>
          ) : (
            <div className="space-y-3">
              {complaints.map((c) => (
                <div key={c._id} className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 text-xs space-y-2">
                  <div className="flex justify-between font-bold">
                    <span>{c.category} • {c.reporter?.name} ({c.reporterRole}) → {c.reportedUser?.name} ({c.reportedRole})</span>
                    <span className="uppercase text-emerald-700">{c.status}</span>
                  </div>
                  <p className="text-zinc-700">{c.description}</p>
                  {c.status !== 'resolved' && c.status !== 'dismissed' && (
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => handleResolveComplaint(c._id, 'warning')}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold">Issue Warning</button>
                      <button onClick={() => handleResolveComplaint(c._id, 'classroom_restriction')}
                        className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-bold">Restrict Interaction</button>
                      <button onClick={() => handleResolveComplaint(c._id, 'dismissed')}
                        className="px-3 py-1.5 rounded-lg bg-zinc-200 text-zinc-800 font-bold">Dismiss</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'contactLogs' && (
        <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-3">
          <h2 className="text-lg font-extrabold text-zinc-900">Immutable Contact Access Audit Logs</h2>
          {contactLogs.length === 0 ? (
            <p className="text-xs text-zinc-500">No contact reveal attempts logged yet.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {contactLogs.map((l) => (
                <div key={l._id} className="bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-xs flex justify-between gap-2">
                  <div>
                    <strong>{l.actor?.name || l.actorRole}</strong> → {l.targetStudent?.name} ({l.dataType}) —{' '}
                    <span className="font-bold">{l.outcome}</span> | Reason: {l.reason}
                  </div>
                  <span className="text-zinc-400">{new Date(l.timestamp).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'enrollments' && (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-3">
            <h2 className="text-base font-extrabold text-zinc-900">Student Enrollments ({enrollments.length})</h2>
            {enrollments.length === 0 ? (
              <p className="text-xs text-zinc-500">No enrollments yet.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {enrollments.map((e) => (
                  <div key={e._id} className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-xs flex justify-between gap-2">
                    <span><strong>{e.student?.name}</strong> → {e.teacherProfile?.displayName} ({e.subject})</span>
                    <span className="font-bold uppercase text-emerald-700">{e.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-3">
            <h2 className="text-base font-extrabold text-zinc-900">Demo Class Bookings ({demoBookings.length})</h2>
            {demoBookings.length === 0 ? (
              <p className="text-xs text-zinc-500">No demo bookings yet.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {demoBookings.map((d) => (
                  <div key={d._id} className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-xs flex justify-between gap-2">
                    <span><strong>{d.student?.name}</strong> → {d.teacherProfile?.displayName} ({d.subject})</span>
                    <span className="font-bold uppercase text-amber-700">{d.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'shortages' && (
        <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-3">
          <h2 className="text-lg font-extrabold text-zinc-900">Subject Teacher Shortages (From Waitlist)</h2>
          {shortages.length === 0 ? (
            <p className="text-xs text-zinc-500">No waiting subject shortages recorded.</p>
          ) : (
            <div className="grid sm:grid-cols-3 gap-3">
              {shortages.map((s, i) => (
                <div key={i} className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs">
                  <p className="font-extrabold text-zinc-900">{s.subject}</p>
                  <p className="text-zinc-600">State: {s.state}</p>
                  <p className="text-amber-900 font-bold mt-1">{s.waitingCount} student(s) waiting</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'auditLogs' && (
        <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-3">
          <h2 className="text-lg font-extrabold text-zinc-900">Immutable Admin Audit Logs</h2>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-zinc-500">No audit entries recorded yet.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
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
      )}
    </div>
  );
}
