import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { classroomAPI } from '../../api/classroom';
import BackButton from '../../components/common/BackButton';

export default function TeacherClassroomPage() {
  const [batches, setBatches] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [revealedContact, setRevealedContact] = useState(null);
  const [revealReason, setRevealReason] = useState('');
  const [noteText, setNoteText] = useState('');
  const [actionReason, setActionReason] = useState('');

  // New batch form
  const [batchName, setBatchName] = useState('');
  const [batchSubject, setBatchSubject] = useState('');
  const [batchMode, setBatchMode] = useState('online');
  const [batchSchedule, setBatchSchedule] = useState('');

  const loadClassroom = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, sRes] = await Promise.all([
        classroomAPI.listBatches(),
        classroomAPI.listAssignedStudents(),
      ]);
      setBatches(bRes?.data?.data?.batches || []);
      setStudents(sRes?.data?.data?.students || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load classroom');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClassroom();
  }, [loadClassroom]);

  const handleCreateBatch = async (e) => {
    e.preventDefault();
    try {
      await classroomAPI.createBatch({
        name: batchName,
        subject: batchSubject,
        mode: batchMode,
        scheduleNote: batchSchedule,
      });
      toast.success('Class batch created!');
      setBatchName('');
      setBatchSubject('');
      setBatchSchedule('');
      await loadClassroom();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create batch');
    }
  };

  const handleInspectStudent = async (studentId) => {
    setRevealedContact(null);
    try {
      const { data } = await classroomAPI.getAssignedStudentDetail(studentId);
      setSelectedStudent(data?.data || null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load student details');
    }
  };

  const handleRevealContact = async (dataType) => {
    if (!selectedStudent?.student?._id) return;
    if (revealReason.trim().length < 5) {
      toast.error('Please enter a reason (min 5 chars) for the audit log.');
      return;
    }
    try {
      const { data } = await classroomAPI.revealContact(selectedStudent.student._id, {
        dataType,
        reason: revealReason,
      });
      setRevealedContact(data?.data || null);
      toast.success('Contact revealed and logged in audit trail.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Contact reveal denied');
    }
  };

  const handleAddNote = async () => {
    if (!selectedStudent?.student?._id || !noteText.trim()) return;
    try {
      await classroomAPI.addNote(selectedStudent.student._id, noteText);
      toast.success('Classroom note saved');
      setNoteText('');
      await handleInspectStudent(selectedStudent.student._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add note');
    }
  };

  const handleRequestRemoval = async (requestType) => {
    if (!selectedStudent?.student?._id) return;
    if (actionReason.trim().length < 5) {
      toast.error('Enter a valid reason (min 5 chars)');
      return;
    }
    try {
      await classroomAPI.requestRemoval(selectedStudent.student._id, {
        requestType,
        reason: actionReason,
      });
      toast.success('Request submitted to Super Admin (student history stays intact).');
      setActionReason('');
      await loadClassroom();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Request failed');
    }
  };

  const handleRestrict = async () => {
    if (!selectedStudent?.student?._id) return;
    if (actionReason.trim().length < 5) {
      toast.error('Enter a valid reason (min 5 chars)');
      return;
    }
    try {
      await classroomAPI.restrictStudent(selectedStudent.student._id, actionReason);
      toast.success('Classroom interaction restricted (safety & admin communication preserved).');
      setActionReason('');
      await handleInspectStudent(selectedStudent.student._id);
      await loadClassroom();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to restrict student');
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
      <BackButton to="/dashboard" label="Back to Teacher Dashboard" />

      <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs">
        <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">
          System 11 — Classroom &amp; Minor Safety
        </span>
        <h1 className="text-2xl font-extrabold text-zinc-900 mt-1.5">My Class Batches &amp; Assigned Students</h1>
        <p className="text-xs text-zinc-500 mt-0.5">
          Only students assigned to you are visible. Student phone &amp; parent contacts are masked by default and every reveal is audit-logged.
        </p>
      </div>

      {/* Create Batch */}
      <form onSubmit={handleCreateBatch} className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-3">
        <h2 className="text-base font-extrabold text-zinc-900">Create Class Batch</h2>
        <div className="grid sm:grid-cols-4 gap-3">
          <input value={batchName} onChange={(e) => setBatchName(e.target.value)} required placeholder="Batch Name (e.g. NEET Physics Evening)"
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs" />
          <input value={batchSubject} onChange={(e) => setBatchSubject(e.target.value)} required placeholder="Subject (e.g. Physics)"
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs" />
          <select value={batchMode} onChange={(e) => setBatchMode(e.target.value)}
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs">
            <option value="online">Online</option><option value="offline">Offline</option><option value="hybrid">Hybrid</option>
          </select>
          <input value={batchSchedule} onChange={(e) => setBatchSchedule(e.target.value)} placeholder="Schedule (e.g. Mon/Wed/Fri 6 PM)"
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs" />
        </div>
        <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
          + Create Batch
        </button>

        {batches.length > 0 && (
          <div className="grid sm:grid-cols-3 gap-2.5 pt-3">
            {batches.map((b) => (
              <div key={b._id} className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-xs">
                <p className="font-bold text-zinc-900">{b.name}</p>
                <p className="text-zinc-600">{b.subject} • {b.mode}</p>
                {b.scheduleNote && <p className="text-zinc-400 mt-0.5">{b.scheduleNote}</p>}
              </div>
            ))}
          </div>
        )}
      </form>

      {/* Assigned Students List */}
      <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-3">
        <h2 className="text-base font-extrabold text-zinc-900">Assigned Students ({students.length})</h2>
        {students.length === 0 ? (
          <p className="text-xs text-zinc-500 py-6 text-center">
            No students assigned to your classes yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {students.map((s) => (
              <div key={s.assignmentId} className="flex flex-wrap items-center justify-between gap-3 bg-zinc-50 border border-zinc-200 rounded-2xl p-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-extrabold text-zinc-900">{s.name}</span>
                    {s.isMinor && (
                      <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                        Minor • Consent: {s.guardianConsentStatus}
                      </span>
                    )}
                    {s.isRestrictedInClassroom && (
                      <span className="text-[10px] font-bold bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded-full">
                        Restricted
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Subject: {s.subject} • Phone (masked): {s.maskedPhone || '—'} • Email (masked): {s.maskedEmail || '—'}
                  </p>
                </div>
                <button type="button" onClick={() => handleInspectStudent(s.studentId)}
                  className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800">
                  Manage Student
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Selected Student Classroom Controls */}
      {selectedStudent && (
        <div className="bg-white border-2 border-emerald-500 rounded-3xl p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-zinc-900">
              Classroom Control: {selectedStudent.student?.name}
            </h3>
            <button onClick={() => setSelectedStudent(null)} className="text-xs font-bold text-zinc-500">✕ Close</button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-xs bg-zinc-50 border border-zinc-200 rounded-2xl p-4">
            <div className="space-y-1">
              <p><strong>Education Level:</strong> {selectedStudent.student?.educationLevel || '—'}</p>
              <p><strong>Minor Status:</strong> {selectedStudent.student?.isMinor ? 'Yes (Guardian consent enforced)' : 'No'}</p>
              <p><strong>Guardian Consent:</strong> {selectedStudent.student?.guardianConsentStatus}</p>
              <p><strong>Masked Phone:</strong> {selectedStudent.student?.maskedPhone || 'Not provided'}</p>
            </div>
            <div className="space-y-1">
              <p><strong>Parent / Guardian:</strong> {selectedStudent.student?.parentContact?.name || 'Not linked'}</p>
              <p><strong>Masked Parent Phone:</strong> {selectedStudent.student?.parentContact?.maskedPhone || '—'}</p>
              <p><strong>Roadmap Progress:</strong> {selectedStudent.roadmapSummary ? `${selectedStudent.roadmapSummary.title} (${selectedStudent.roadmapSummary.overallProgress}%)` : 'No roadmap yet'}</p>
            </div>
          </div>

          {/* Contact Reveal (Audit Logged) */}
          <div className="border border-amber-200 bg-amber-50/60 rounded-2xl p-4 space-y-2.5">
            <p className="text-xs font-bold text-amber-900">
              Audit-Logged Contact Reveal (Blocked for minors without approved guardian consent)
            </p>
            <div className="flex flex-wrap gap-2">
              <input value={revealReason} onChange={(e) => setRevealReason(e.target.value)}
                placeholder="Reason for accessing contact (min 5 chars)"
                className="flex-1 min-w-[200px] bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs" />
              <button type="button" onClick={() => handleRevealContact('STUDENT_PHONE')}
                className="px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700">
                Reveal Student Phone
              </button>
              <button type="button" onClick={() => handleRevealContact('PARENT_CONTACT')}
                className="px-3.5 py-2 rounded-xl bg-zinc-800 text-white text-xs font-bold hover:bg-zinc-900">
                Reveal Parent Contact
              </button>
            </div>
            {revealedContact && (
              <div className="bg-white border border-amber-200 rounded-xl p-3 text-xs text-zinc-800">
                <strong>Revealed ({revealedContact.dataType}):</strong>{' '}
                {typeof revealedContact.revealedValue === 'object'
                  ? `${revealedContact.revealedValue.name} — ${revealedContact.revealedValue.phone} (${revealedContact.revealedValue.email})`
                  : revealedContact.revealedValue}
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="flex gap-2">
            <input value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Add classroom progress note..."
              className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs" />
            <button type="button" onClick={handleAddNote}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
              Save Note
            </button>
          </div>

          {/* Non-destructive Safety & Removal Controls (NO delete student) */}
          <div className="border-t border-zinc-100 pt-3 space-y-2">
            <input value={actionReason} onChange={(e) => setActionReason(e.target.value)}
              placeholder="Reason for class removal / reassignment / restriction..."
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs" />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => handleRequestRemoval('removal')}
                className="px-3.5 py-2 rounded-xl bg-zinc-100 text-zinc-800 border border-zinc-200 text-xs font-bold hover:bg-zinc-200">
                Request Class Removal
              </button>
              <button type="button" onClick={() => handleRequestRemoval('reassignment')}
                className="px-3.5 py-2 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold hover:bg-teal-100">
                Request Reassignment
              </button>
              <button type="button" onClick={handleRestrict}
                className="px-3.5 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-bold hover:bg-red-100">
                Restrict Classroom Interaction
              </button>
            </div>
            <p className="text-[11px] text-zinc-400">
              Note: Teachers cannot delete student accounts or academic history. Restrictions never block safety reporting or Super Admin communication.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
