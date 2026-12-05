import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { teacherAPI } from '../../api/teacher';

const STATUS_BADGE = {
  verified: { label: 'Verified Teacher', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  pending_review: { label: 'Pending Super Admin Review', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  rejected: { label: 'Verification Rejected', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  suspended: { label: 'Account Suspended', cls: 'bg-red-50 text-red-700 border-red-200' },
  unverified: { label: 'Unverified — Submit Docs', cls: 'bg-zinc-100 text-zinc-700 border-zinc-200' },
};

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    teacherAPI
      .getMyProfile()
      .then(({ data }) => {
        setProfile(data?.data?.profile || null);
        setAvailability(data?.data?.availability || null);
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load teacher workspace'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-10 h-10 border-4 border-zinc-200 border-t-emerald-600 rounded-full animate-spin" />
      </div>
    );
  }

  const badge = STATUS_BADGE[profile?.verificationStatus] || STATUS_BADGE.unverified;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-gradient-to-br from-emerald-50 via-white to-teal-50 border border-emerald-200/80 rounded-3xl p-6 sm:p-8 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className={`inline-block text-xs font-bold px-3 py-1 rounded-full border mb-2 ${badge.cls}`}>
            {badge.label}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900">
            Welcome, {profile?.displayName || user?.name}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 mt-1">
            Manage your subjects, syllabus expertise, weekly availability, and private verification documents.
          </p>
        </div>
        <div className="flex gap-2.5 flex-wrap">
          <Link
            to="/dashboard/teacher/enrollments"
            className="px-5 py-2.5 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-sm font-bold hover:bg-amber-100 shadow-xs"
          >
            Demos &amp; Enrollments →
          </Link>
          <Link
            to="/dashboard/teacher/classroom"
            className="px-5 py-2.5 rounded-xl bg-zinc-900 text-white text-sm font-bold hover:bg-zinc-800 shadow-xs"
          >
            Classroom &amp; Students →
          </Link>
          <Link
            to="/dashboard/teacher/profile"
            className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 shadow-xs"
          >
            Profile &amp; Verification →
          </Link>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-xs font-semibold">
          {error}
        </div>
      )}

      {profile?.verificationRemarks && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900">
          <strong>Admin Review Note:</strong> {profile.verificationRemarks}
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs">
          <p className="text-xs font-bold text-zinc-500 uppercase">Subjects Configured</p>
          <p className="text-3xl font-extrabold text-zinc-900 mt-1">{profile?.subjects?.length || 0}</p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs">
          <p className="text-xs font-bold text-zinc-500 uppercase">Weekly Availability Slots</p>
          <p className="text-3xl font-extrabold text-emerald-700 mt-1">
            {availability?.weeklySlots?.length || 0}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs">
          <p className="text-xs font-bold text-zinc-500 uppercase">Student Reviews</p>
          <p className="text-3xl font-extrabold text-amber-600 mt-1">
            {profile?.reviewCount || 0}
            {profile?.reviewCount > 0 ? ` (${profile.ratingAverage}★)` : ''}
          </p>
        </div>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs space-y-3">
        <h2 className="text-base font-extrabold text-zinc-900">Verification &amp; Visibility Rules</h2>
        <ul className="list-disc list-inside text-xs text-zinc-600 space-y-1.5">
          <li>Only <strong>Admin-verified</strong> active teachers appear in the public verified directory.</li>
          <li>Your personal phone, personal email, home address, and ID proof documents remain strictly private (visible only to you and the Super Admin).</li>
          <li>Batch enrollments, demo booking workflows, and classroom management will be enabled in the next phase.</li>
        </ul>
      </div>
    </div>
  );
}
