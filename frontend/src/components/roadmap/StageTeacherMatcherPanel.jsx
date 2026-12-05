import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { enrollmentAPI } from '../../api/enrollment';

const LIFECYCLE_BADGE = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  ACCEPTED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  CANCELLED: 'bg-zinc-100 text-zinc-500 border-zinc-200',
  COMPLETED: 'bg-teal-50 text-teal-800 border-teal-200',
};

export default function StageTeacherMatcherPanel({ roadmap }) {
  const [matchData, setMatchData] = useState(null);
  const [demoBookings, setDemoBookings] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState(null);
  const [noteByTeacher, setNoteByTeacher] = useState({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, dRes, eRes] = await Promise.all([
        enrollmentAPI.getStageTeachers(),
        enrollmentAPI.listMyDemoBookings(),
        enrollmentAPI.listMyEnrollments(),
      ]);
      setMatchData(mRes?.data?.data || null);
      setDemoBookings(dRes?.data?.data?.demoBookings || []);
      setEnrollments(eRes?.data?.data?.enrollments || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load matched teachers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleJoinWaitlist = async (subject) => {
    setBusyKey(`wait:${subject}`);
    try {
      await enrollmentAPI.joinWaitlist({
        subject,
        stageIndex: matchData?.currentStage?.stageIndex || 1,
        roadmapId: roadmap?._id,
        preferredMode: roadmap?.goalInput?.learningMode || 'any',
        preferredLanguage: roadmap?.goalInput?.preferredLanguage || 'en',
      });
      toast.success(`Joined waitlist for ${subject}!`);
      await loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not join waitlist');
    } finally {
      setBusyKey(null);
    }
  };

  const handleBookDemo = async (teacherId, subject) => {
    setBusyKey(`demo:${teacherId}:${subject}`);
    try {
      await enrollmentAPI.createDemoBooking({
        teacherProfileId: teacherId,
        subject,
        stageIndex: matchData?.currentStage?.stageIndex || 1,
        roadmapId: roadmap?._id,
        studentNote: noteByTeacher[`${teacherId}:${subject}`] || '',
      });
      toast.success('Demo booking requested (PENDING teacher approval).');
      await loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Demo booking failed');
    } finally {
      setBusyKey(null);
    }
  };

  const handleRequestEnrollment = async (teacherId, subject) => {
    setBusyKey(`enroll:${teacherId}:${subject}`);
    try {
      await enrollmentAPI.requestEnrollment({
        teacherProfileId: teacherId,
        subject,
        stageIndex: matchData?.currentStage?.stageIndex || 1,
        roadmapId: roadmap?._id,
        mode: roadmap?.goalInput?.learningMode || 'online',
        studentNote: noteByTeacher[`${teacherId}:${subject}`] || '',
      });
      toast.success('Enrollment request sent (PENDING teacher approval).');
      await loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Enrollment request failed');
    } finally {
      setBusyKey(null);
    }
  };

  const handleCancelDemo = async (id) => {
    try {
      await enrollmentAPI.cancelDemoBooking(id);
      toast.success('Demo booking cancelled');
      await loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel');
    }
  };

  const handleCancelEnrollment = async (id) => {
    try {
      await enrollmentAPI.cancelEnrollment(id);
      toast.success('Enrollment cancelled');
      await loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel');
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center">
        <div className="w-8 h-8 border-4 border-zinc-200 border-t-emerald-600 rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stage Context & Estimate Disclaimer */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              Current Stage Matching (Verified Teachers Only)
            </span>
            <h2 className="text-lg font-extrabold text-zinc-900 mt-1.5">
              {matchData?.currentStage
                ? `Stage ${matchData.currentStage.stageIndex}: ${matchData.currentStage.title}`
                : 'No active stage found'}
            </h2>
          </div>
          {matchData?.excludedFutureStagesCount > 0 && (
            <span className="text-[11px] font-semibold text-zinc-500 bg-zinc-100 border border-zinc-200 px-3 py-1 rounded-full">
              {matchData.excludedFutureStagesCount} future stage(s) kept separate
            </span>
          )}
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2 text-xs text-amber-900">
          <strong>Estimate — not a guarantee:</strong>{' '}
          {matchData?.disclaimer || 'Estimate only — match score does not guarantee teaching outcomes or admission.'}
        </div>
      </div>

      {/* Subject-wise Matches or Shortage Waitlist */}
      {(matchData?.subjectMatches || []).map((sm) => (
        <div key={sm.subject} className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-extrabold text-zinc-900">Subject: {sm.subject}</h3>
            {sm.topics?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {sm.topics.map((t, i) => (
                  <span key={i} className="text-[11px] bg-zinc-100 border border-zinc-200 px-2 py-0.5 rounded-md text-zinc-700">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>

          {sm.teachers?.length === 0 ? (
            <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-zinc-800">
                  {sm.shortageMessage || 'No verified teacher currently available for this subject'}
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Join the subject waitlist to notify Super Admin and get alerted when a verified teacher joins.
                </p>
              </div>
              {sm.alreadyWaitlisted ? (
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-xl">
                  ✓ On Waitlist
                </span>
              ) : (
                <button
                  type="button"
                  disabled={busyKey === `wait:${sm.subject}`}
                  onClick={() => handleJoinWaitlist(sm.subject)}
                  className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800 disabled:opacity-50"
                >
                  {busyKey === `wait:${sm.subject}` ? 'Joining...' : 'Join Waitlist / Notify Me'}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {sm.teachers.map((m) => {
                const t = m.teacher;
                const key = `${t._id}:${sm.subject}`;
                return (
                  <div key={t._id} className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link to={`/dashboard/teachers/${t._id}`} className="text-sm font-extrabold text-zinc-900 hover:text-emerald-700">
                            {t.displayName}
                          </Link>
                          <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                            ✓ Verified
                          </span>
                          <span className="text-[11px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-full">
                            {m.matchScore}% Est. Match
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          {t.highestQualification || 'Educator'} • {t.yearsOfExperience || 0} yrs exp • {(t.teachingModes || []).join(', ')}
                        </p>
                      </div>
                      <Link to={`/dashboard/teachers/${t._id}`}
                        className="text-xs font-bold text-emerald-700 hover:underline">
                        View Full Profile →
                      </Link>
                    </div>

                    {m.matchReasons?.length > 0 && (
                      <div className="bg-white border border-zinc-200 rounded-xl p-3 text-xs text-zinc-700">
                        <strong className="text-emerald-800">Why Matched:</strong> {m.matchReasons.join(' • ')}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 items-center">
                      <input
                        value={noteByTeacher[key] || ''}
                        onChange={(e) => setNoteByTeacher((prev) => ({ ...prev, [key]: e.target.value }))}
                        placeholder="Optional message/preferred time for teacher..."
                        className="flex-1 min-w-[180px] bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        disabled={busyKey === `demo:${key}`}
                        onClick={() => handleBookDemo(t._id, sm.subject)}
                        className="px-3.5 py-2 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold hover:bg-amber-100 disabled:opacity-50"
                      >
                        Book Demo (Pending Approval)
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `enroll:${key}`}
                        onClick={() => handleRequestEnrollment(t._id, sm.subject)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50"
                      >
                        Request Enrollment
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}

      {/* Student Demo Bookings & Enrollments Status Tracker */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-extrabold text-zinc-900">My Demo Bookings ({demoBookings.length})</h3>
          {demoBookings.length === 0 ? (
            <p className="text-xs text-zinc-500">No demo class bookings yet.</p>
          ) : (
            <div className="space-y-2">
              {demoBookings.map((b) => (
                <div key={b._id} className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-xs space-y-1">
                  <div className="flex justify-between font-bold">
                    <span>{b.subject} — {b.teacherProfile?.displayName}</span>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] ${LIFECYCLE_BADGE[b.status] || ''}`}>
                      {b.status}
                    </span>
                  </div>
                  {b.teacherResponseNote && <p className="text-zinc-600">Teacher Note: {b.teacherResponseNote}</p>}
                  {['PENDING', 'ACCEPTED'].includes(b.status) && (
                    <button onClick={() => handleCancelDemo(b._id)} className="text-red-600 font-bold hover:underline">
                      Cancel Booking
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-extrabold text-zinc-900">My Enrollments ({enrollments.length})</h3>
          {enrollments.length === 0 ? (
            <p className="text-xs text-zinc-500">No enrollment requests yet.</p>
          ) : (
            <div className="space-y-2">
              {enrollments.map((en) => (
                <div key={en._id} className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-xs space-y-1">
                  <div className="flex justify-between font-bold">
                    <span>{en.subject} — {en.teacherProfile?.displayName}</span>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] ${LIFECYCLE_BADGE[en.status] || ''}`}>
                      {en.status}
                    </span>
                  </div>
                  {en.teacherResponseNote && <p className="text-zinc-600">Teacher Note: {en.teacherResponseNote}</p>}
                  {['PENDING', 'ACCEPTED'].includes(en.status) && (
                    <button onClick={() => handleCancelEnrollment(en._id)} className="text-red-600 font-bold hover:underline">
                      Cancel Enrollment
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
