import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { teacherAPI } from '../../api/teacher';
import BackButton from '../../components/common/BackButton';

function TeacherCard({ teacher }) {
  return (
    <Link
      to={`/dashboard/teachers/${teacher._id}`}
      className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs hover:border-emerald-400 hover:shadow-md transition-all flex flex-col justify-between space-y-3"
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center font-extrabold text-emerald-700 shrink-0 overflow-hidden">
              {teacher.photoUrl ? (
                <img src={teacher.photoUrl} alt={teacher.displayName} className="w-full h-full object-cover" />
              ) : (
                teacher.displayName?.[0] || 'T'
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-zinc-900 truncate">{teacher.displayName}</h3>
              <p className="text-[11px] text-zinc-500 truncate">{teacher.highestQualification || 'Educator'}</p>
            </div>
          </div>
          <span
            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${
              teacher.isVerified
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {teacher.isVerified ? '✓ Verified' : teacher.verificationBadge || 'Unverified'}
          </span>
        </div>

        {teacher.intro && <p className="text-xs text-zinc-600 line-clamp-2">{teacher.intro}</p>}

        {teacher.subjects?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {teacher.subjects.slice(0, 4).map((s, idx) => (
              <span key={idx} className="text-[10px] font-semibold bg-zinc-100 border border-zinc-200 text-zinc-700 px-2 py-0.5 rounded-md">
                {s.subjectName}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-zinc-100 flex items-center justify-between text-[11px] text-zinc-500">
        <span>{teacher.yearsOfExperience || 0} yrs exp</span>
        <span>{(teacher.teachingModes || []).join(' / ')}</span>
        <span className="font-bold text-emerald-700">
          {teacher.reviewCount > 0 ? `${teacher.ratingAverage}★ (${teacher.reviewCount})` : 'View Profile →'}
        </span>
      </div>
    </Link>
  );
}

export default function TeachersDirectoryPage() {
  const [verifiedTeachers, setVerifiedTeachers] = useState([]);
  const [unverifiedTeachers, setUnverifiedTeachers] = useState([]);
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('');
  const [mode, setMode] = useState('');
  const [includeUnverified, setIncludeUnverified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await teacherAPI.list({
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(subject.trim() ? { subject: subject.trim() } : {}),
        ...(mode ? { mode } : {}),
        includeUnverified: includeUnverified ? 'true' : 'false',
      });
      setVerifiedTeachers(data?.data?.verifiedTeachers || []);
      setUnverifiedTeachers(data?.data?.unverifiedTeachers || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load teachers');
    } finally {
      setLoading(false);
    }
  }, [search, subject, mode, includeUnverified]);

  useEffect(() => {
    loadTeachers();
  }, [loadTeachers]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <BackButton to="/dashboard" label="Back to Dashboard" />

      <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs space-y-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">
            Teacher Discovery
          </span>
          <h1 className="text-2xl font-extrabold text-zinc-900 mt-1.5">Verified Teachers &amp; Subject Experts</h1>
          <p className="text-xs text-zinc-500">
            By default, only Admin-verified teachers are shown. Personal contacts and private verification docs are never exposed.
          </p>
        </div>

        <div className="grid sm:grid-cols-4 gap-3">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search teacher or qualification..."
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2 text-sm" />
          <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Filter by subject (e.g. Physics)"
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2 text-sm" />
          <select value={mode} onChange={(e) => setMode(e.target.value)}
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2 text-sm">
            <option value="">All Modes</option>
            <option value="online">Online</option>
            <option value="offline">Offline</option>
            <option value="hybrid">Hybrid</option>
          </select>
          <label className="flex items-center gap-2 text-xs font-semibold text-zinc-700 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 cursor-pointer">
            <input type="checkbox" checked={includeUnverified} onChange={(e) => setIncludeUnverified(e.target.checked)} />
            Show unverified separately
          </label>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-xs font-semibold">{error}</div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-10 h-10 border-4 border-zinc-200 border-t-emerald-600 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-base font-extrabold text-zinc-900">
              Verified Teachers ({verifiedTeachers.length})
            </h2>
            {verifiedTeachers.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center text-sm text-zinc-500">
                No verified teachers currently available for this subject or filter.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {verifiedTeachers.map((t) => <TeacherCard key={t._id} teacher={t} />)}
              </div>
            )}
          </section>

          {includeUnverified && (
            <section className="space-y-3">
              <h2 className="text-base font-extrabold text-amber-800">
                Unverified / Pending Verification ({unverifiedTeachers.length})
              </h2>
              <p className="text-xs text-amber-700">
                These teachers have not yet completed Super Admin document verification.
              </p>
              {unverifiedTeachers.length === 0 ? (
                <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-6 text-center text-xs text-zinc-500">
                  No unverified teacher profiles matching this filter.
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {unverifiedTeachers.map((t) => <TeacherCard key={t._id} teacher={t} />)}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
