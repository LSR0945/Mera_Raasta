import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { enrollmentAPI } from '../../api/enrollment';
import BackButton from '../../components/common/BackButton';

const LIFECYCLE_BADGE = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  ACCEPTED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  CANCELLED: 'bg-zinc-100 text-zinc-500 border-zinc-200',
  COMPLETED: 'bg-teal-50 text-teal-800 border-teal-200',
};

export default function TeacherEnrollmentsPage() {
  const [demoBookings, setDemoBookings] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, eRes] = await Promise.all([
        enrollmentAPI.listTeacherDemoBookings(),
        enrollmentAPI.listTeacherEnrollments(),
      ]);
      setDemoBookings(dRes?.data?.data?.demoBookings || []);
      setEnrollments(eRes?.data?.data?.enrollments || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load demo and enrollment requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleDemoRespond = async (id, status) => {
    try {
      await enrollmentAPI.respondDemoBooking(id, { status, note: notes[id] || '' });
      toast.success(`Demo booking marked ${status}`);
      await loadRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update demo booking');
    }
  };

  const handleEnrollmentRespond = async (id, status) => {
    try {
      await enrollmentAPI.respondEnrollment(id, { status, note: notes[id] || '' });
      toast.success(`Enrollment marked ${status}`);
      await loadRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update enrollment');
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
    <div className="max-w-5xl mx-auto space-y-6">
      <BackButton to="/dashboard" label="Back to Teacher Dashboard" />

      <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs">
        <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">
          System 12 — Approval Lifecycle
        </span>
        <h1 className="text-2xl font-extrabold text-zinc-900 mt-1.5">Demo Bookings &amp; Enrollment Requests</h1>
        <p className="text-xs text-zinc-500">
          Students are never auto-enrolled without your explicit approval. Accepting an enrollment creates a protected classroom assignment.
        </p>
      </div>

      {/* Incoming Demo Bookings */}
      <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-3">
        <h2 className="text-base font-extrabold text-zinc-900">Incoming Demo Class Requests ({demoBookings.length})</h2>
        {demoBookings.length === 0 ? (
          <p className="text-xs text-zinc-500">No demo requests yet.</p>
        ) : (
          <div className="space-y-3">
            {demoBookings.map((b) => (
              <div key={b._id} className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 text-xs space-y-2.5">
                <div className="flex justify-between items-center flex-wrap gap-2 font-bold">
                  <span>{b.student?.name || 'Student'} • {b.subject} (Stage {b.stageIndex})</span>
                  <span className={`px-2.5 py-0.5 rounded-full border text-[10px] ${LIFECYCLE_BADGE[b.status] || ''}`}>
                    {b.status}
                  </span>
                </div>
                {b.studentNote && <p className="text-zinc-600">Student Note: {b.studentNote}</p>}
                {['PENDING', 'ACCEPTED'].includes(b.status) && (
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={notes[b._id] || ''}
                      onChange={(e) => setNotes((p) => ({ ...p, [b._id]: e.target.value }))}
                      placeholder="Response note (required if rejecting)"
                      className="flex-1 min-w-[180px] bg-white border border-zinc-200 rounded-xl px-3 py-1.5 text-xs"
                    />
                    {b.status === 'PENDING' && (
                      <>
                        <button onClick={() => handleDemoRespond(b._id, 'ACCEPTED')}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold">Accept</button>
                        <button onClick={() => handleDemoRespond(b._id, 'REJECTED')}
                          className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-bold">Reject</button>
                      </>
                    )}
                    {b.status === 'ACCEPTED' && (
                      <>
                        <button onClick={() => handleDemoRespond(b._id, 'COMPLETED')}
                          className="px-3 py-1.5 rounded-xl bg-teal-600 text-white font-bold">Mark Completed</button>
                        <button onClick={() => handleDemoRespond(b._id, 'CANCELLED')}
                          className="px-3 py-1.5 rounded-xl bg-zinc-200 text-zinc-800 font-bold">Cancel</button>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Incoming Enrollments */}
      <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-3">
        <h2 className="text-base font-extrabold text-zinc-900">Incoming Enrollment Requests ({enrollments.length})</h2>
        {enrollments.length === 0 ? (
          <p className="text-xs text-zinc-500">No enrollment requests yet.</p>
        ) : (
          <div className="space-y-3">
            {enrollments.map((en) => (
              <div key={en._id} className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 text-xs space-y-2.5">
                <div className="flex justify-between items-center flex-wrap gap-2 font-bold">
                  <span>{en.student?.name || 'Student'} • {en.subject} ({en.mode})</span>
                  <span className={`px-2.5 py-0.5 rounded-full border text-[10px] ${LIFECYCLE_BADGE[en.status] || ''}`}>
                    {en.status}
                  </span>
                </div>
                {en.studentNote && <p className="text-zinc-600">Student Note: {en.studentNote}</p>}
                {['PENDING', 'ACCEPTED'].includes(en.status) && (
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={notes[en._id] || ''}
                      onChange={(e) => setNotes((p) => ({ ...p, [en._id]: e.target.value }))}
                      placeholder="Response note (required if rejecting)"
                      className="flex-1 min-w-[180px] bg-white border border-zinc-200 rounded-xl px-3 py-1.5 text-xs"
                    />
                    {en.status === 'PENDING' && (
                      <>
                        <button onClick={() => handleEnrollmentRespond(en._id, 'ACCEPTED')}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold">Approve &amp; Enroll</button>
                        <button onClick={() => handleEnrollmentRespond(en._id, 'REJECTED')}
                          className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-bold">Reject</button>
                      </>
                    )}
                    {en.status === 'ACCEPTED' && (
                      <>
                        <button onClick={() => handleEnrollmentRespond(en._id, 'COMPLETED')}
                          className="px-3 py-1.5 rounded-xl bg-teal-600 text-white font-bold">Mark Completed</button>
                        <button onClick={() => handleEnrollmentRespond(en._id, 'CANCELLED')}
                          className="px-3 py-1.5 rounded-xl bg-zinc-200 text-zinc-800 font-bold">Cancel</button>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
