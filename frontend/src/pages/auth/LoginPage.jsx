import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import Logo from '../../components/common/Logo';
import Captcha from '../../components/common/Captcha';

function FieldWrapper({ children, delay = 0 }) {
  const [show, setShow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setShow(true), delay); return () => clearTimeout(t); }, [delay]);
  return <div className={`transition-all duration-500 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`}>{children}</div>;
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [captchaVerified, setCaptchaVerified] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!captchaVerified) return toast.error('Solve the captcha first!');
    setSubmitting(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      if (err.response?.data?.code === 'EMAIL_NOT_VERIFIED') {
        toast.error('Please verify your email first. Opening verification page...');
        setTimeout(() => {
          navigate(`/verify-email?email=${encodeURIComponent(email)}&sent=1`);
        }, 1200);
      } else {
        toast.error(err.response?.data?.message || 'Login failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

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
                Welcome<br />
                <span className="text-emerald-600">Back!</span>
              </h1>
              <p className="text-zinc-600 text-lg leading-relaxed max-w-md">
                Log in to continue your career journey on Raasta. Your personalized roadmap is waiting.
              </p>
            </div>

            <div className="space-y-3.5 mb-12">
              {[
                { icon: '🎯', text: 'Profile-based career matching' },
                { icon: '🗺️', text: 'Step-by-step career roadmaps' },
                { icon: '🤖', text: 'Bilingual AI career counselor' },
                { icon: '📊', text: 'Progress tracking & analytics' },
              ].map((f, i) => (
                <div key={i} className="flex items-center gap-3.5">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-base border border-zinc-200/90 shadow-xs">{f.icon}</div>
                  <span className="text-sm text-zinc-700 font-medium">{f.text}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3.5">
              {[{ n: '3 Roles', l: 'Student · Parent · Mentor' }, { n: 'AI + Govt', l: 'AISHE & LGD Data' }, { n: 'Stepwise', l: 'Custom Roadmaps' }].map((s, i) => (
                <div key={i} className="bg-white rounded-2xl p-4 text-center border border-zinc-200/90 shadow-xs">
                  <p className="text-base font-extrabold text-zinc-900">{s.n}</p>
                  <p className="text-[11px] text-zinc-500 mt-1">{s.l}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ═══ RIGHT PANEL — Form ═══ */}
        <div className="flex-1 flex items-center justify-center px-5 py-10 bg-white">
          <div className="w-full max-w-[430px]">
            <div className="flex items-center justify-between mb-8">
              <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 px-3 py-2 rounded-xl hover:bg-zinc-100 transition-all">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                Home
              </Link>
              <div className="lg:hidden"><Logo size="small" /></div>
            </div>

            <div className="mb-8">
              <h1 className="text-3xl font-black text-zinc-900 mb-2 tracking-tight">Sign In</h1>
              <p className="text-zinc-500 text-sm">Enter your credentials to access your Raasta dashboard.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <FieldWrapper delay={100}>
                <div>
                  <label className="block text-[11px] font-bold text-zinc-500 mb-2 uppercase tracking-wider">Email Address</label>
                  <div className="relative group">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-emerald-600 transition-colors">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg>
                    </span>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                      className="w-full pl-12 pr-4 py-3.5 border border-zinc-200 rounded-2xl text-sm text-zinc-900 bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 outline-none transition-all placeholder:text-zinc-400"
                      placeholder="you@example.com" />
                    {email && <div className="absolute right-4 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-emerald-500" />}
                  </div>
                </div>
              </FieldWrapper>

              <FieldWrapper delay={150}>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">Password</label>
                    <div className="flex items-center gap-3">
                      <Link to="/forgot-password" className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 transition-colors">Forgot?</Link>
                      <span className="text-zinc-300">|</span>
                      <Link to="/change-password" className="text-xs font-semibold text-amber-600 hover:text-amber-700 transition-colors">Change</Link>
                    </div>
                  </div>
                  <div className="relative group">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-emerald-600 transition-colors">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
                    </span>
                    <input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required
                      className="w-full pl-12 pr-12 py-3.5 border border-zinc-200 rounded-2xl text-sm text-zinc-900 bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 outline-none transition-all placeholder:text-zinc-400"
                      placeholder="Enter your password" />
                    <button type="button" onClick={() => setShow(!show)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 transition-colors">
                      {show ? (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                      )}
                    </button>
                  </div>
                </div>
              </FieldWrapper>

              <FieldWrapper delay={200}>
                <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4">
                  <Captcha onVerify={setCaptchaVerified} />
                </div>
              </FieldWrapper>

              <FieldWrapper delay={250}>
                <button type="submit" disabled={submitting || !captchaVerified}
                  className="w-full py-3.5 rounded-2xl font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm shadow-emerald-600/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.99]">
                  <span className="flex items-center justify-center gap-2">
                    {submitting ? 'Signing In...' : 'Sign In'}
                  </span>
                </button>
              </FieldWrapper>
            </form>

            {import.meta.env.DEV && (
              <>
                <div className="flex items-center gap-4 my-6">
                  <div className="flex-1 h-[1px] bg-zinc-200" />
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">dev quick fill</span>
                  <div className="flex-1 h-[1px] bg-zinc-200" />
                </div>
                <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-200">
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2.5">Demo Accounts (Local Dev)</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { role: 'Student', email: 'rahul@student.com', border: 'border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50' },
                      { role: 'Parent', email: 'priya@parent.com', border: 'border-amber-200 hover:border-amber-400 hover:bg-amber-50' },
                      { role: 'Mentor', email: 'amit@mentor.com', border: 'border-teal-200 hover:border-teal-400 hover:bg-teal-50' },
                    ].map((d) => (
                      <button key={d.role} type="button" onClick={() => { setEmail(d.email); setPassword('password123'); }}
                        className={`p-2.5 rounded-xl border ${d.border} bg-white text-center transition-all active:scale-95`}>
                        <span className="text-xs font-bold text-zinc-800 block">{d.role}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <p className="text-center text-sm text-zinc-500 mt-8">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="font-bold text-emerald-600 hover:text-emerald-700 transition-colors">Create free account</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}