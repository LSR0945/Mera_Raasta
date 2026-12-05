import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { teacherAPI } from '../../api/teacher';
import BackButton from '../../components/common/BackButton';

export default function TeacherPublicProfilePage() {
  const { id } = useParams();
  const [teacher, setTeacher] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    teacherAPI
      .getPublicProfile(id)
      .then(({ data }) => {
        setTeacher(data?.data?.teacher || null);
        setReviews(data?.data?.reviews || []);
      })
      .catch((err) => setError(err.response?.data?.message || 'Teacher profile not found'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-10 h-10 border-4 border-zinc-200 border-t-emerald-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !teacher) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <BackButton to="/dashboard/teachers" label="Back to Teachers" />
        <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center text-sm text-zinc-600">
          {error || 'Teacher not found'}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <BackButton to="/dashboard/teachers" label="Back to Teachers" />

      <div className="bg-white border border-zinc-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-2xl font-extrabold text-emerald-700 overflow-hidden">
              {teacher.photoUrl ? (
                <img src={teacher.photoUrl} alt={teacher.displayName} className="w-full h-full object-cover" />
              ) : (
                teacher.displayName?.[0] || 'T'
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-extrabold text-zinc-900">{teacher.displayName}</h1>
                <span
                  className={`text-xs font-bold px-3 py-0.5 rounded-full border ${
                    teacher.isVerified
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {teacher.isVerified ? '✓ Admin Verified' : teacher.verificationBadge}
                </span>
              </div>
              <p className="text-sm text-zinc-600 mt-0.5">
                {teacher.highestQualification || 'Qualification not listed'} • {teacher.yearsOfExperience || 0} years experience
              </p>
              {(teacher.location?.district || teacher.location?.state) && (
                <p className="text-xs text-zinc-500 mt-0.5">
                  {[teacher.location.city, teacher.location.district, teacher.location.state].filter(Boolean).join(', ')}
                </p>
              )}
            </div>
          </div>

          <div className="bg-zinc-50 border border-zinc-200 rounded-2xl px-4 py-3 text-xs space-y-1">
            <p><strong>Modes:</strong> {(teacher.teachingModes || []).join(', ') || 'Not specified'}</p>
            <p><strong>Languages:</strong> {(teacher.languages || []).join(', ') || 'Not specified'}</p>
            <p>
              <strong>Fees:</strong>{' '}
              {teacher.feeStructure?.monthlyInr
                ? `₹${teacher.feeStructure.monthlyInr}/month`
                : teacher.feeStructure?.perHourInr
                  ? `₹${teacher.feeStructure.perHourInr}/hr`
                  : 'Contact after enrollment approval'}
            </p>
          </div>
        </div>

        {teacher.intro && <p className="text-sm text-zinc-700 leading-relaxed">{teacher.intro}</p>}
        {teacher.teachingStyle && (
          <p className="text-xs text-zinc-600 bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5">
            <strong>Teaching Style:</strong> {teacher.teachingStyle}
          </p>
        )}
      </div>

      {/* Subjects & Syllabus */}
      <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-3">
        <h2 className="text-base font-extrabold text-zinc-900">Subjects &amp; Syllabus Coverage</h2>
        {teacher.subjects?.length > 0 ? (
          <div className="grid sm:grid-cols-2 gap-3">
            {teacher.subjects.map((sub, i) => (
              <div key={i} className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 space-y-1.5">
                <p className="text-sm font-extrabold text-zinc-900">{sub.subjectName}</p>
                {sub.targetClasses?.length > 0 && (
                  <p className="text-[11px] text-zinc-600">Classes: {sub.targetClasses.join(', ')}</p>
                )}
                {sub.targetExams?.length > 0 && (
                  <p className="text-[11px] text-emerald-700 font-semibold">Exams: {sub.targetExams.join(', ')}</p>
                )}
                {sub.chapters?.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {sub.chapters.map((ch, j) => (
                      <span key={j} className="text-[10px] bg-white border border-zinc-200 px-2 py-0.5 rounded-md">{ch}</span>
                    ))}
                  </div>
                )}
                {sub.syllabusNotes && <p className="text-xs text-zinc-600 pt-1">{sub.syllabusNotes}</p>}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-zinc-500">No subjects listed yet.</p>
        )}
      </div>

      {/* Degrees & Past Institutions */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs space-y-2">
          <h3 className="text-sm font-extrabold text-zinc-900">Degrees &amp; Certificates</h3>
          {teacher.degreesAndCertificates?.length > 0 ? (
            <ul className="space-y-1.5 text-xs text-zinc-700">
              {teacher.degreesAndCertificates.map((d, i) => (
                <li key={i}>• <strong>{d.title}</strong> {d.institution ? `— ${d.institution}` : ''}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-zinc-500">None listed.</p>
          )}
        </div>
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs space-y-2">
          <h3 className="text-sm font-extrabold text-zinc-900">Past Institutions</h3>
          {teacher.pastInstitutions?.length > 0 ? (
            <ul className="space-y-1.5 text-xs text-zinc-700">
              {teacher.pastInstitutions.map((inst, i) => (
                <li key={i}>• <strong>{inst.name}</strong> {inst.role ? `(${inst.role})` : ''}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-zinc-500">None listed.</p>
          )}
        </div>
      </div>

      {/* Availability */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs space-y-3">
        <h2 className="text-base font-extrabold text-zinc-900">Weekly Availability</h2>
        {teacher.availability?.weeklySlots?.length > 0 ? (
          <div className="grid sm:grid-cols-3 gap-2.5">
            {teacher.availability.weeklySlots.map((slot, i) => (
              <div key={i} className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-xs">
                <p className="font-bold text-zinc-900">{slot.day}</p>
                <p className="text-zinc-600">{slot.startTime} – {slot.endTime} ({slot.mode})</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-zinc-500">No availability slots published yet.</p>
        )}
      </div>

      {/* Real Reviews */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs space-y-3">
        <h2 className="text-base font-extrabold text-zinc-900">Verified Student Reviews ({reviews.length})</h2>
        {reviews.length === 0 ? (
          <p className="text-xs text-zinc-500">No student reviews yet.</p>
        ) : (
          <div className="space-y-2.5">
            {reviews.map((r) => (
              <div key={r._id} className="bg-zinc-50 border border-zinc-200 rounded-xl p-3.5 text-xs space-y-1">
                <div className="flex justify-between font-bold text-zinc-800">
                  <span>{r.studentName}</span>
                  <span className="text-amber-600">{r.rating} ★</span>
                </div>
                {r.comment && <p className="text-zinc-600">{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
