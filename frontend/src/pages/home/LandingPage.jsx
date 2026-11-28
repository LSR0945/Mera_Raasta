import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiCompass, FiMap, FiMessageSquare, FiBookOpen, FiUsers, FiAward, FiCheck, FiMenu, FiX } from 'react-icons/fi';
import Logo from '../../components/common/Logo';
import { useAuth } from '../../hooks/useAuth';

const CAPABILITIES = [
  {
    icon: FiCompass,
    title: 'Career Matching & Comparison',
    desc: 'Compare careers side by side with Indian salary ranges, entry paths, pros, cons, and recommendations tailored to your education level, skills, and budget.',
    accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  },
  {
    icon: FiMap,
    title: 'Step-by-Step Roadmaps',
    desc: 'Generate a personalized milestone roadmap from Class 8 through postgraduate levels with trackable steps, timelines, and curated free or paid resources.',
    accent: 'text-amber-700 bg-amber-50 border-amber-200',
  },
  {
    icon: FiMessageSquare,
    title: 'Bilingual AI Counselor',
    desc: 'Ask career, exam (JEE, NEET, UPSC, GATE), or coding questions in English, Hindi, or Hinglish with persistent multi-chat history.',
    accent: 'text-teal-700 bg-teal-50 border-teal-200',
  },
  {
    icon: FiBookOpen,
    title: 'Colleges, Courses & Schemes',
    desc: 'Search Indian colleges by state, city, fees, and stream alongside scholarships and government schemes backed by AISHE and LGD data.',
    accent: 'text-orange-700 bg-orange-50 border-orange-200',
  },
  {
    icon: FiAward,
    title: 'Career Readiness & Quizzes',
    desc: 'Practice interview quizzes, browse hands-on project ideas, and explore internships and entry-level roles in one place.',
    accent: 'text-rose-700 bg-rose-50 border-rose-200',
  },
  {
    icon: FiUsers,
    title: 'Parent & Mentor Portals',
    desc: 'Parents can monitor roadmap progress and activity logs; mentors can review student milestones and leave direct guidance notes.',
    accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  },
];

const WORKFLOW = [
  { step: '01', title: 'Create your account', desc: 'Sign up as a student, parent, or mentor and verify your email with a 6-digit code.' },
  { step: '02', title: 'Complete onboarding', desc: 'Share your class or degree, state/city, target career, subject interests, skills, and budget.' },
  { step: '03', title: 'Review tailored plans', desc: 'Inspect Plan A, B, and C career fits and generate an actionable step-by-step roadmap.' },
  { step: '04', title: 'Track steady progress', desc: 'Check off milestones, practice quizzes, find nearby colleges, and ask the counselor anytime.' },
];

const ROLES = [
  {
    name: 'Student',
    tagline: 'Plan your studies and career path',
    points: ['Profile-based career fit plans (A/B/C)', 'Custom roadmaps with step tracking', 'Nearby college & scholarship search', 'Bilingual AI counselor & interview quizzes'],
    border: 'border-emerald-200 hover:border-emerald-300',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cta: 'bg-emerald-600 hover:bg-emerald-700',
  },
  {
    name: 'Parent',
    tagline: 'Stay informed without micromanaging',
    points: ['Link or create child student accounts', 'View roadmap completion at a glance', 'Inspect categorized activity timeline', 'Explore verified education & scheme options'],
    border: 'border-amber-200 hover:border-amber-300',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    cta: 'bg-amber-600 hover:bg-amber-700',
  },
  {
    name: 'Mentor',
    tagline: 'Guide assigned learners effectively',
    points: ['Monitor assigned student progress', 'Inspect each learner’s current roadmap', 'Leave timestamped guidance notes', 'Review past feedback in one place'],
    border: 'border-teal-200 hover:border-teal-300',
    badge: 'bg-teal-50 text-teal-700 border-teal-200',
    cta: 'bg-teal-600 hover:bg-teal-700',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-white text-zinc-900">
      {/* Navbar */}
      <nav className={`sticky top-0 inset-x-0 z-50 transition-all duration-200 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md border-b border-zinc-200/90 shadow-sm'
          : 'bg-white/90 backdrop-blur-sm border-b border-zinc-100'
      }`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo size="default" />
            <span className="hidden lg:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
              Career &amp; Education
            </span>
          </div>

          <div className="hidden md:flex items-center gap-1 bg-zinc-100/80 border border-zinc-200/70 rounded-full p-1">
            <a href="#features" className="px-4 py-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-900 rounded-full hover:bg-white transition-all">Features</a>
            <a href="#how-it-works" className="px-4 py-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-900 rounded-full hover:bg-white transition-all">How It Works</a>
            <a href="#roles" className="px-4 py-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-900 rounded-full hover:bg-white transition-all">Portals</a>
          </div>

          <div className="hidden md:flex items-center gap-2.5">
            {user ? (
              <Link to="/dashboard" className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm shadow-emerald-600/20 transition-all">
                Open Dashboard <FiArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="px-4 py-2 text-sm font-semibold text-zinc-700 hover:text-zinc-900 rounded-xl hover:bg-zinc-100 transition-colors">Sign In</Link>
                <Link to="/register" className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm shadow-emerald-600/20 transition-all">
                  Get Started <FiArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>

          <button onClick={() => setMenuOpen((v) => !v)} aria-label="Toggle menu" className="md:hidden p-2 rounded-xl text-zinc-700 hover:bg-zinc-100 transition-colors">
            {menuOpen ? <FiX className="w-5 h-5" /> : <FiMenu className="w-5 h-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden bg-white border-b border-zinc-200 px-4 py-4 space-y-1.5 shadow-lg">
            <a href="#features" onClick={() => setMenuOpen(false)} className="block px-3.5 py-2.5 text-sm font-medium text-zinc-700 rounded-xl hover:bg-zinc-100">Features</a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)} className="block px-3.5 py-2.5 text-sm font-medium text-zinc-700 rounded-xl hover:bg-zinc-100">How It Works</a>
            <a href="#roles" onClick={() => setMenuOpen(false)} className="block px-3.5 py-2.5 text-sm font-medium text-zinc-700 rounded-xl hover:bg-zinc-100">Portals</a>
            <div className="pt-3 mt-2 border-t border-zinc-200 flex flex-col gap-2">
              {user ? (
                <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="w-full text-center py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold">Open Dashboard</Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="w-full text-center py-2.5 rounded-xl bg-zinc-100 text-zinc-800 text-sm font-semibold">Sign In</Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)} className="w-full text-center py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold">Get Started</Link>
                </>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Hero */}
      <header className="pt-16 pb-20 sm:pt-24 sm:pb-24 px-4 sm:px-6 lg:px-8 border-b border-zinc-100 bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.08),_transparent_62%)]">
        <div className="max-w-5xl mx-auto text-center">
          <p className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 mb-6">
            Built for Indian Students, Parents &amp; Mentors
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-zinc-900 leading-[1.1] mb-6">
            Clear career planning from school to your first job.
          </h1>
          <p className="text-base sm:text-lg text-zinc-600 max-w-2xl mx-auto leading-relaxed mb-9">
            Raasta helps students choose subjects, compare career paths, build step-by-step roadmaps, discover Indian colleges, and practice for interviews — while keeping parents and mentors in sync.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link to={user ? '/dashboard' : '/register'} className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-7 py-3.5 rounded-xl font-semibold text-sm sm:text-base shadow-sm shadow-emerald-600/20 transition-all">
              {user ? 'Go to Dashboard' : 'Create Free Account'} <FiArrowRight className="w-4 h-4" />
            </Link>
            <a href="#features" className="inline-flex items-center gap-2 bg-white hover:bg-zinc-50 border border-zinc-200 text-zinc-800 px-7 py-3.5 rounded-xl font-semibold text-sm sm:text-base shadow-sm transition-colors">
              Explore Features
            </a>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 max-w-3xl mx-auto mt-14 text-left">
            {[
              { label: 'Regulatory Subject Rules', value: 'NMC · AICTE · ICAI · UPSC', desc: 'Checks mandatory Class 11–12 subjects for your career goal.' },
              { label: 'Indian Location & Colleges', value: 'LGD & AISHE Data', desc: 'Filter nearby colleges by state, district, stream, and fees.' },
              { label: 'Bilingual Guidance', value: 'English & Hindi', desc: 'Switch dashboard language or chat with the AI counselor in either.' },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl bg-white border border-zinc-200/90 shadow-sm p-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">{item.label}</p>
                <p className="text-base font-bold text-zinc-900 mt-1">{item.value}</p>
                <p className="text-xs text-zinc-600 mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* Capabilities */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">What&apos;s Inside</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 tracking-tight mb-3">Practical tools you can actually use</h2>
            <p className="text-zinc-600 text-sm sm:text-base">Every module on this page is live inside your dashboard — built for real student decisions.</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div key={cap.title} className="rounded-2xl bg-white border border-zinc-200/90 p-6 shadow-sm hover:shadow-md hover:border-zinc-300 transition-all">
                  <div className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-4 ${cap.accent}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-zinc-900 mb-2">{cap.title}</h3>
                  <p className="text-sm text-zinc-600 leading-relaxed">{cap.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8 border-t border-zinc-200/80 bg-zinc-50/70">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-700 mb-2">Workflow</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 tracking-tight">How Raasta works</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WORKFLOW.map((w) => (
              <div key={w.step} className="rounded-2xl bg-white border border-zinc-200/90 shadow-sm p-6">
                <span className="text-xs font-mono font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200/70">STEP {w.step}</span>
                <h3 className="text-base font-bold text-zinc-900 mt-4 mb-2">{w.title}</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">{w.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section id="roles" className="py-20 px-4 sm:px-6 lg:px-8 border-t border-zinc-200/80 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">Three Dedicated Portals</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 tracking-tight">Designed around each role</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {ROLES.map((r) => (
              <div key={r.name} className={`rounded-2xl bg-white border ${r.border} shadow-sm p-7 flex flex-col transition-all`}>
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-xl font-bold text-zinc-900">{r.name}</h3>
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${r.badge}`}>Portal</span>
                </div>
                <p className="text-sm text-zinc-600 mt-1 mb-5">{r.tagline}</p>
                <ul className="space-y-2.5 mb-7 flex-1">
                  {r.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 text-sm text-zinc-700">
                      <FiCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                <Link to="/register" className={`w-full text-center py-3 rounded-xl text-sm font-semibold text-white transition-colors ${r.cta}`}>
                  Join as {r.name}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-200 bg-zinc-50 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <Logo size="small" />
            <p className="text-xs text-zinc-600 mt-2">Career &amp; education guidance for Indian students, parents, and mentors.</p>
          </div>
          <div className="flex flex-wrap gap-6 text-sm text-zinc-600">
            <a href="#features" className="hover:text-zinc-900 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-zinc-900 transition-colors">How It Works</a>
            <a href="#roles" className="hover:text-zinc-900 transition-colors">Portals</a>
            <Link to="/login" className="hover:text-zinc-900 transition-colors">Sign In</Link>
            <Link to="/register" className="hover:text-zinc-900 transition-colors">Register</Link>
          </div>
        </div>
        <div className="max-w-6xl mx-auto mt-8 pt-6 border-t border-zinc-200 text-xs text-zinc-500">
          &copy; {new Date().getFullYear()} Raasta.
        </div>
      </footer>
    </div>
  );
}