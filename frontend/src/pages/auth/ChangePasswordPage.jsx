import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import Logo from '../../components/common/Logo';

export default function ChangePasswordPage() {
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const strength = (p) => { let s = 0; if (p.length >= 8) s++; if (/[A-Z]/.test(p)) s++; if (/[0-9]/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++; return s; };
  const str = strength(newPassword);
  const strColors = ['bg-red-500', 'bg-orange-500', 'bg-amber-500', 'bg-emerald-500'];
  const strLabels = ['Weak', 'Fair', 'Good', 'Strong'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) return toast.error('Passwords do not match');
    if (newPassword.length < 8) return toast.error('Password must be at least 8 characters');
    if (currentPassword === newPassword) return toast.error('New password must be different');
    setSubmitting(true);
    try {
      await api.post('/auth/change-password', { email, currentPassword, newPassword });
      toast.success('Password changed successfully! Please login with your new password.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-zinc-50/60 text-zinc-900 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[420px]">
        <div className="flex items-center justify-between mb-8">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 px-3 py-2 rounded-xl hover:bg-zinc-200/60 transition-all">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
            Home
          </Link>
          <Logo size="small" />
        </div>

        <div className="bg-white border border-zinc-200 rounded-3xl shadow-sm p-8">
          <h1 className="text-2xl font-bold text-zinc-900 mb-2 text-center">Change Password</h1>
          <p className="text-zinc-500 text-sm mb-7 text-center">Update your account password.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1.5">Email Address</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                className="w-full px-4 py-3 border border-zinc-200 rounded-2xl text-sm text-zinc-900 bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 outline-none placeholder:text-zinc-400"
                placeholder="you@example.com" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1.5">Current Password</label>
              <div className="relative">
                <input type={showCurrent ? 'text' : 'password'} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required
                  className="w-full px-4 pr-16 py-3 border border-zinc-200 rounded-2xl text-sm text-zinc-900 bg-white focus:border-emerald-500 outline-none placeholder:text-zinc-400"
                  placeholder="Enter current password" />
                <button type="button" onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-zinc-500 hover:text-zinc-900">
                  {showCurrent ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1.5">New Password</label>
              <div className="relative">
                <input type={showNew ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8}
                  className="w-full px-4 pr-16 py-3 border border-zinc-200 rounded-2xl text-sm text-zinc-900 bg-white focus:border-emerald-500 outline-none placeholder:text-zinc-400"
                  placeholder="Min 8 characters" />
                <button type="button" onClick={() => setShowNew(!showNew)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-zinc-500 hover:text-zinc-900">
                  {showNew ? 'Hide' : 'Show'}
                </button>
              </div>
              {newPassword && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex gap-1.5">{[0, 1, 2, 3].map((i) => <div key={i} className={`h-1.5 flex-1 rounded-full transition-all ${i < str ? strColors[str - 1] : 'bg-zinc-200'}`} />)}</div>
                  <p className={`text-xs font-semibold ${str >= 3 ? 'text-emerald-600' : str >= 2 ? 'text-amber-600' : 'text-red-600'}`}>{strLabels[str - 1] || 'Too short'}</p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1.5">Confirm New Password</label>
              <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required
                className={`w-full px-4 py-3 border rounded-2xl text-sm text-zinc-900 bg-white focus:border-emerald-500 outline-none placeholder:text-zinc-400 ${confirmPassword && newPassword !== confirmPassword ? 'border-red-400' : 'border-zinc-200'}`}
                placeholder="Re-enter new password" />
              {confirmPassword && newPassword !== confirmPassword && <p className="text-xs text-red-600 font-semibold mt-1.5">Passwords do not match</p>}
            </div>

            <button type="submit" disabled={submitting || !email || !currentPassword || newPassword.length < 8 || newPassword !== confirmPassword}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-2xl font-bold text-sm disabled:opacity-50 transition-all shadow-sm">
              {submitting ? 'Changing...' : 'Change Password'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link to="/login" className="text-sm font-semibold text-emerald-600 hover:text-emerald-700">← Back to Login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
