import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import Logo from '../../components/common/Logo';

export default function RegisterPage() {
  const [step, setStep] = useState(1);
  const [role, setRole] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const roles = [
    { value: 'student', label: 'Student', icon: '🎓', desc: 'Explore careers & get guidance', activeBg: 'bg-emerald-50 border-emerald-500', iconBg: 'bg-emerald-50 border-emerald-200', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { value: 'parent', label: 'Parent', icon: '👨‍👩‍👧', desc: "Track your child's progress", activeBg: 'bg-amber-50 border-amber-500', iconBg: 'bg-amber-50 border-amber-200', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
    { value: 'mentor', label: 'Mentor', icon: '🧑‍🏫', desc: 'Guide & mentor students', activeBg: 'bg-teal-50 border-teal-500', iconBg: 'bg-teal-50 border-teal-200', badge: 'bg-teal-50 text-teal-700 border-teal-200' },
    { value: 'teacher', label: 'Teacher', icon: '👩‍🏫', desc: 'Teach subjects & verify expertise', activeBg: 'bg-emerald-50 border-emerald-500', iconBg: 'bg-emerald-50 border-emerald-200', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  ];

  const passwordStrength = (p) => { let s = 0; if (p.length >= 8) s++; if (/[A-Z]/.test(p)) s++; if (/[0-9]/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++; return s; };
  const strength = passwordStrength(password);
  const strengthColors = ['bg-red-500', 'bg-orange-500', 'bg-amber-500', 'bg-emerald-500'];
  const strengthLabels = ['Weak', 'Fair', 'Good', 'Strong'];
  const strengthTextColors = ['text-red-600', 'text-orange-600', 'text-amber-600', 'text-emerald-600'];

  const handleNext = () => { if (role && name.trim()) setStep(2); else toast.error('Please select role and enter name'); };
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) return toast.error('Passwords do not match');
    setSubmitting(true);
    try {
      const result = await register({ name, email, password, role });
      if (result?.data?.requiresVerification === false && result?.data?.accessToken) {
        toast.success('Account created successfully!');
        navigate('/dashboard', { replace: true });
      } else if (result?.data?.emailSent === false) {
        toast.error('Account created, but verification email could not be sent. Please resend.');
        navigate(`/verify-email?email=${encodeURIComponent(email)}&error=send`, { replace: true });
      } else {
        toast.success('Account created! 6-digit OTP sent to your email.');
        navigate(`/verify-email?email=${encodeURIComponent(email)}&sent=1`, { replace: true });
      }
    } catch (err) {
      const serverMsg = err.response?.data?.message;
      if (serverMsg && (serverMsg.toLowerCase().includes('already in use') || serverMsg.toLowerCase().includes('already registered'))) {
        toast.error('This email is already registered. Redirecting to login...');
        setTimeout(() => navigate('/login'), 1800);
      } else if (serverMsg) {
        toast.error(serverMsg);
      } else if (!err.response) {
        toast.error('Unable to reach the server. Please check your connection and try again.');
      } else {
        toast.error('Registration failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const selectedRole = roles.find(r => r.value === role);

  return (
    <div className="min-h-screen bg-white text-zinc-900">
      <div className="flex min-h-screen">
        {/* ═══ LEFT PANEL ═══ */}
        <div className="hidden lg:flex lg:w-[48%] relative overflow-hidden border-r border-zinc-200/80 bg-gradient-to-br from-emerald-50/70 via-white to-amber-50/40">
          <div className="relative z-10 flex flex-col justify-center p-12 xl:p-16 w-full">
            <div className="mb-12">
              <Logo size="large" />
            </div>

            <div className="mb-10">
              <h1 className="text-4xl xl:text-5xl font-black text-zinc-900 mb-5 leading-[1.1] tracking-tight">
                Start Your<br />
                <span className="text-emerald-600">Dream Career</span>
              </h1>
              <p className="text-zinc-600 text-lg leading-relaxed max-w-md">
                Built for Indian students, parents, and mentors planning real career steps on Raasta.
              </p>
            </div>

            <div className="space-y-3.5 mb-12">
              {[
                { icon: '🎯', text: 'Profile-based career matching' },
                { icon: '🗺️', text: 'Step-by-step career roadmaps' },
                { icon: '🤖', text: 'Bilingual AI career counselor' },
                { icon: '👨‍👩‍👧', text: 'Dedicated parent & mentor portals' },
                { icon: '🏛️', text: 'Nearby Indian colleges & scholarships' },
              ].map((f, i) => (
                <div key={i} className="flex items-center gap-3.5">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-sm border border-zinc-200/90 shadow-xs">{f.icon}</div>
                  <span className="text-sm text-zinc-700 font-medium">{f.text}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-4">
              {[{ n: '4 Roles', l: 'Student · Parent · Mentor · Teacher' }, { n: 'AISHE', l: 'College Directory' }, { n: 'EN / HI', l: 'Bilingual Support' }].map((s, i) => (
                <div key={i} className="bg-white rounded-2xl p-4 text-center border border-zinc-200/90 shadow-xs">
                  <p className="text-base font-extrabold text-zinc-900">{s.n}</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">{s.l}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ═══ RIGHT PANEL — Form ═══ */}
        <div className="flex-1 flex items-center justify-center px-5 py-10 bg-white">
          <div className="w-full max-w-[420px]">
            <div className="flex items-center justify-between mb-8">
              <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 px-3 py-2 rounded-xl hover:bg-zinc-100 transition-all">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                Home
              </Link>
              <div className="lg:hidden"><Logo size="small" /></div>
            </div>

            <div className="flex items-center gap-3 mb-8">
              {[1, 2].map((s) => (
                <div key={s} className="flex items-center gap-2 flex-1">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${step >= s ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20' : 'bg-zinc-100 text-zinc-500 border border-zinc-200'}`}>
                    {step > s ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                    ) : s}
                  </div>
                  {s < 2 && (
                    <div className="flex-1 h-1 rounded-full bg-zinc-200 overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-500 ${step > 1 ? 'bg-emerald-600 w-full' : 'w-0'}`} />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {step === 1 && (
              <div>
                <h1 className="text-3xl font-black text-zinc-900 mb-2 tracking-tight">Create Account</h1>
                <p className="text-zinc-500 text-sm mb-7">Choose your role and tell us your name.</p>

                <div className="space-y-3 mb-6">
                  {roles.map((r) => (
                    <button key={r.value} type="button" onClick={() => setRole(r.value)}
                      className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all duration-200 text-left group ${
                        role === r.value
                          ? `${r.activeBg} shadow-xs`
                          : 'bg-white border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50/70'
                      }`}>
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl border ${r.iconBg}`}>{r.icon}</div>
                      <div className="flex-1">
                        <p className="font-bold text-zinc-900 text-sm">{r.label}</p>
                        <p className="text-xs text-zinc-500 mt-0.5">{r.desc}</p>
                      </div>
                      {role === r.value && (
                        <div className="w-6 h-6 bg-emerald-600 rounded-full flex items-center justify-center">
                          <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                        </div>
                      )}
                    </button>
                  ))}
                </div>

                <div className="relative mb-6">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>
                  </span>
                  <input type="text" value={name} onChange={(e) => setName(e.target.value)} required
                    className="w-full pl-12 pr-4 py-3.5 border border-zinc-200 rounded-2xl text-sm text-zinc-900 bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 outline-none transition-all placeholder:text-zinc-400"
                    placeholder="Enter your full name" />
                </div>

                <button onClick={handleNext}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-2xl font-bold text-sm shadow-sm shadow-emerald-600/20 transition-all flex items-center justify-center gap-2">
                  Continue
                </button>
              </div>
            )}

            {step === 2 && (
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <button type="button" onClick={() => setStep(1)} className="w-9 h-9 rounded-xl bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 flex items-center justify-center transition-all text-zinc-700">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                  </button>
                  <div>
                    <h1 className="text-2xl font-black text-zinc-900 tracking-tight">Almost Done!</h1>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-sm text-zinc-500">Signing up as</span>
                      <span className={`inline-flex items-center gap-1 border px-2.5 py-0.5 rounded-full text-xs font-bold ${selectedRole?.badge}`}>
                        {selectedRole?.icon} {selectedRole?.label}
                      </span>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg>
                    </span>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                      className="w-full pl-12 pr-4 py-3.5 border border-zinc-200 rounded-2xl text-sm text-zinc-900 bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 outline-none transition-all placeholder:text-zinc-400"
                      placeholder="you@example.com" />
                  </div>

                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
                    </span>
                    <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8}
                      className="w-full pl-12 pr-12 py-3.5 border border-zinc-200 rounded-2xl text-sm text-zinc-900 bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 outline-none transition-all placeholder:text-zinc-400"
                      placeholder="Min 8 characters" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 transition-colors">
                      {showPassword ? (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                      )}
                    </button>
                  </div>

                  {password && (
                    <div className="space-y-1.5">
                      <div className="flex gap-1.5">
                        {[0, 1, 2, 3].map((i) => (
                          <div key={i} className="h-1.5 flex-1 rounded-full bg-zinc-200 overflow-hidden">
                            <div className={`h-full rounded-full transition-all duration-300 ${i < strength ? strengthColors[strength - 1] : ''}`} />
                          </div>
                        ))}
                      </div>
                      <p className={`text-xs font-semibold ${strength >= 3 ? strengthTextColors[3] : strength >= 2 ? strengthTextColors[2] : strengthTextColors[strength - 1] || 'text-zinc-400'}`}>
                        {strength > 0 ? strengthLabels[strength - 1] : 'Too short'}
                      </p>
                    </div>
                  )}

                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
                    </span>
                    <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required
                      className={`w-full pl-12 pr-4 py-3.5 border rounded-2xl text-sm text-zinc-900 bg-white outline-none transition-all placeholder:text-zinc-400 ${confirmPassword && password !== confirmPassword ? 'border-red-400 focus:border-red-500' : 'border-zinc-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15'}`}
                      placeholder="Confirm password" />
                    {confirmPassword && password !== confirmPassword && (
                      <p className="text-xs text-red-600 font-semibold mt-1.5 ml-1">Passwords do not match</p>
                    )}
                  </div>

                  <button type="submit" disabled={submitting || !email || password.length < 8 || password !== confirmPassword}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-2xl font-bold text-sm shadow-sm shadow-emerald-600/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2">
                    {submitting ? 'Creating Account...' : 'Create Account'}
                  </button>
                </form>
              </div>
            )}

            <p className="text-center text-sm text-zinc-500 mt-8">
              Already have an account?{' '}
              <Link to="/login" className="font-bold text-emerald-600 hover:text-emerald-700 transition-colors">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}