import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authAPI } from '../../api/auth';
import Logo from '../../components/common/Logo';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const initialEmail = params.get('email') || '';
  const initialOtp = params.get('otp') || '';
  const sendError = params.get('error') === 'send';
  const navigate = useNavigate();

  const [status, setStatus] = useState('idle'); // idle | success
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [otpInput, setOtpInput] = useState(initialOtp.replace(/\D/g, '').slice(0, 6));

  const handleSuccess = useCallback((tokenValue, msg) => {
    if (tokenValue) {
      localStorage.setItem('accessToken', tokenValue);
      setStatus('success');
      setMessage(msg || 'Email verified successfully! Opening your dashboard...');
      toast.success('Email verified! Welcome to Raasta.');
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 1400);
      return;
    }
    setStatus('success');
    setMessage(msg || 'Email verified! Please sign in to continue.');
    toast.success('Email verified! Please sign in.');
    setTimeout(() => {
      navigate('/login', { replace: true });
    }, 1500);
  }, [navigate]);

  useEffect(() => {
    if (!email || status === 'success') return;
    let isMounted = true;
    const interval = setInterval(async () => {
      try {
        const { data } = await authAPI.checkVerificationStatus(email.trim());
        if (isMounted && data.data?.verified) {
          clearInterval(interval);
          handleSuccess(null, 'Your email has been verified. Redirecting to login...');
        }
      } catch {
        // Ignore transient polling failures
      }
    }, 4000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [email, status, handleSuccess]);

  const handleManualCheck = async () => {
    if (!email.trim()) return toast.error('Please enter your registered email address');
    setChecking(true);
    try {
      const { data } = await authAPI.checkVerificationStatus(email.trim());
      if (data.data?.verified) {
        handleSuccess(null, 'Your email is verified! Redirecting to login...');
      } else {
        toast('Not verified yet. Please enter the 6-digit OTP sent to your email.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not check verification status');
    } finally {
      setChecking(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return toast.error('Please enter your email address');
    const cleanOtp = otpInput.replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) return toast.error('Please enter the 6-digit OTP');
    setSending(true);
    try {
      const { data } = await authAPI.verifyEmail(email.trim(), cleanOtp);
      if (data.success) {
        handleSuccess(data.data?.accessToken, data.message || 'Email verified!');
      } else {
        toast.error(data.message || 'Verification failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid or expired OTP');
    } finally {
      setSending(false);
    }
  };

  const handleResend = async (e) => {
    e.preventDefault();
    if (!email.trim()) return toast.error('Please enter your email address');
    setSending(true);
    try {
      const { data } = await authAPI.resendVerification(email.trim());
      toast.success(data.message || 'A new 6-digit OTP has been sent to your email.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not resend verification email.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50/60 text-zinc-900 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[460px]">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 px-3 py-2 rounded-xl hover:bg-zinc-200/60 transition-all">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
            Home
          </Link>
          <Logo size="small" />
        </div>

        <div className="bg-white border border-zinc-200 rounded-3xl shadow-sm p-7 sm:p-9 text-center">
          {status === 'success' ? (
            <>
              <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                <svg className="w-7 h-7 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-zinc-900 mb-2">Email Verified</h1>
              <p className="text-zinc-500 text-sm mb-6">{message}</p>
              <button
                onClick={() => navigate('/login')}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-2xl font-bold text-sm transition-all shadow-sm"
              >
                Continue
              </button>
            </>
          ) : (
            <>
              <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                <svg className="w-7 h-7 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                </svg>
              </div>

              <h1 className="text-2xl font-bold text-zinc-900 mb-2">Verify your email</h1>
              <p className="text-zinc-500 text-sm mb-6">
                {sendError
                  ? 'We could not deliver the verification code automatically. Click resend below to try again.'
                  : 'Enter the 6-digit verification code sent to your email address.'}
              </p>

              <form onSubmit={handleOtpSubmit} className="space-y-4 text-left mb-5">
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1.5">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 rounded-2xl bg-white border border-zinc-200 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1.5">6-Digit OTP</label>
                  <input
                    type="text"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    maxLength={6}
                    required
                    placeholder="000000"
                    className="w-full px-4 py-3.5 rounded-2xl bg-white border border-zinc-200 text-center text-2xl font-mono tracking-[0.4em] text-zinc-900 placeholder:text-zinc-300 focus:border-emerald-500 outline-none"
                  />
                  <p className="text-xs text-zinc-400 mt-1.5">Code expires in 10 minutes.</p>
                </div>
                <button
                  type="submit"
                  disabled={sending || otpInput.length !== 6}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-2xl font-bold text-sm disabled:opacity-50 transition-all shadow-sm"
                >
                  {sending ? 'Verifying...' : 'Verify Email'}
                </button>
              </form>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-4 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={sending}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-xs font-semibold text-zinc-700 transition-all"
                >
                  Resend OTP
                </button>
                <button
                  type="button"
                  onClick={handleManualCheck}
                  disabled={checking}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-xs font-semibold text-zinc-700 transition-all"
                >
                  {checking ? 'Checking...' : 'Check Status'}
                </button>
              </div>

              <div className="mt-6">
                <Link to="/login" className="text-sm font-semibold text-emerald-600 hover:text-emerald-700">← Back to Login</Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
