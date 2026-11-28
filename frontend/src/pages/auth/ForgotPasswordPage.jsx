import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import Logo from '../../components/common/Logo';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      toast.success(data.message);
      if (data.otp) {
        setOtp(data.otp);
        toast.success(`Dev Mode OTP: ${data.otp}`, { duration: 10000 });
      }
      setStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send reset code');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/verify-reset-otp', { email, otp });
      setResetToken(data.data.resetToken);
      toast.success('OTP verified!');
      setStep(3);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) return toast.error('Passwords do not match');
    if (newPassword.length < 8) return toast.error('Password must be at least 8 characters');
    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', { email, resetToken, newPassword });
      toast.success('Password reset! Please login.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = ['Email', 'Verify', 'New Password'];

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

        <div className="flex items-center justify-center gap-2 mb-8">
          {stepLabels.map((label, i) => (
            <div key={label} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${step > i + 1 ? 'bg-emerald-600 text-white' : step === i + 1 ? 'bg-emerald-600 text-white shadow-sm' : 'bg-zinc-200 text-zinc-500'}`}>
                {step > i + 1 ? '✓' : i + 1}
              </div>
              {i < stepLabels.length - 1 && <div className={`w-8 h-0.5 ${step > i + 1 ? 'bg-emerald-600' : 'bg-zinc-200'}`} />}
            </div>
          ))}
        </div>

        <div className="bg-white border border-zinc-200 rounded-3xl shadow-sm p-8">
          {step === 1 && (
            <>
              <h1 className="text-2xl font-bold text-zinc-900 mb-2">Forgot Password?</h1>
              <p className="text-zinc-500 text-sm mb-6">Enter your registered email to receive a 6-digit reset OTP.</p>
              <form onSubmit={handleSendOTP} className="space-y-5">
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                  className="w-full px-4 py-3.5 border border-zinc-200 rounded-2xl text-sm text-zinc-900 bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 outline-none placeholder:text-zinc-400"
                  placeholder="you@example.com" />
                <button type="submit" disabled={submitting}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-2xl font-bold text-sm disabled:opacity-50 transition-all shadow-sm">
                  {submitting ? 'Sending...' : 'Send OTP'}
                </button>
              </form>
            </>
          )}
          {step === 2 && (
            <>
              <h1 className="text-2xl font-bold text-zinc-900 mb-2">Enter OTP</h1>
              <p className="text-zinc-500 text-sm mb-6">Sent to <span className="font-semibold text-zinc-900">{email}</span></p>
              <form onSubmit={handleVerifyOTP} className="space-y-5">
                <input type="text" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} required maxLength={6}
                  className="w-full px-4 py-3.5 border border-zinc-200 rounded-2xl text-zinc-900 bg-white focus:border-emerald-500 outline-none text-center text-2xl tracking-[0.5em] font-mono placeholder:text-zinc-300"
                  placeholder="000000" />
                <button type="submit" disabled={submitting || otp.length !== 6}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-2xl font-bold text-sm disabled:opacity-50 transition-all shadow-sm">
                  {submitting ? 'Verifying...' : 'Verify OTP'}
                </button>
                <button type="button" onClick={() => setStep(1)} className="w-full text-sm font-semibold text-zinc-500 hover:text-zinc-900">Change email</button>
              </form>
            </>
          )}
          {step === 3 && (
            <>
              <h1 className="text-2xl font-bold text-zinc-900 mb-2">New Password</h1>
              <p className="text-zinc-500 text-sm mb-6">Create a strong password (at least 8 characters).</p>
              <form onSubmit={handleResetPassword} className="space-y-5">
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8}
                    className="w-full px-4 py-3.5 border border-zinc-200 rounded-2xl text-sm text-zinc-900 bg-white focus:border-emerald-500 outline-none placeholder:text-zinc-400 pr-16"
                    placeholder="Min 8 characters" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-zinc-500 hover:text-zinc-900">
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required
                  className={`w-full px-4 py-3.5 border rounded-2xl text-sm text-zinc-900 bg-white focus:border-emerald-500 outline-none placeholder:text-zinc-400 ${confirmPassword && newPassword !== confirmPassword ? 'border-red-400' : 'border-zinc-200'}`}
                  placeholder="Confirm password" />
                {confirmPassword && newPassword !== confirmPassword && <p className="text-xs text-red-600 font-semibold">Passwords do not match</p>}
                <button type="submit" disabled={submitting || newPassword.length < 8 || newPassword !== confirmPassword}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-2xl font-bold text-sm disabled:opacity-50 transition-all shadow-sm">
                  {submitting ? 'Resetting...' : 'Reset Password'}
                </button>
              </form>
            </>
          )}
          <div className="mt-6 text-center">
            <Link to="/login" className="text-sm font-semibold text-emerald-600 hover:text-emerald-700">← Back to Login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
