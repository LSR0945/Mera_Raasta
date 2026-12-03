import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import api from '../../api/axios';
import { nbaAPI } from '../../api/roadmap';
import RoadmapWizard from '../../components/roadmap/RoadmapWizard';
import NextBestActionPanel from '../../components/roadmap/NextBestActionPanel';
import { ESTIMATE_DISCLAIMER_TEXT } from '../../utils/phase2Helpers';

/* ─── Animated Counter ─── */
function AnimCounter({ end, duration = 2000, suffix = '', prefix = '' }) {
  const [val, setVal] = useState(0);
  const ref = useRef(null);
  const started = useRef(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started.current) {
        started.current = true;
        const start = performance.now();
        const step = (now) => {
          const p = Math.min((now - start) / duration, 1);
          setVal(Math.floor(p * end));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    }, { threshold: 0.3 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [end, duration]);
  return <span ref={ref}>{prefix}{val}{suffix}</span>;
}

/* ─── Floating Orbs (background animation) ─── */
function FloatingOrbs() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="absolute rounded-full opacity-20 blur-3xl"
          style={{
            width: `${120 + i * 60}px`, height: `${120 + i * 60}px`,
            background: ['#10b981', '#14b8a6', '#f59e0b', '#059669', '#d97706', '#0d9488'][i],
            top: `${10 + i * 12}%`, left: `${5 + i * 15}%`,
            animation: `float${i % 3} ${6 + i * 2}s ease-in-out infinite`,
          }} />
      ))}
    </div>
  );
}

/* ─── SVG Ring Progress ─── */
function RingProgress({ value, size = 120, stroke = 8, color = '#059669', label }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (value / 100) * c;
  return (
    <div className="flex flex-col items-center gap-2">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(0,0,0,0.08)" strokeWidth={stroke} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
          className="transition-all duration-[2000ms] ease-out" />
      </svg>
      <div className="absolute flex flex-col items-center justify-center" style={{ width: size, height: size }}>
        <span className="text-2xl font-extrabold text-zinc-900">{value}%</span>
      </div>
      {label && <span className="text-xs font-semibold text-zinc-500">{label}</span>}
    </div>
  );
}

/* ─── Card Wrapper ─── */
function Glass({ children, className = '', delay = 0 }) {
  const [show, setShow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setShow(true), delay); return () => clearTimeout(t); }, [delay]);
  return (
    <div className={`bg-white border border-zinc-200/90 rounded-3xl shadow-xs transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'} ${className}`}>
      {children}
    </div>
  );
}

/* ─── Achievement Badge ─── */
function Badge({ icon, label, color, unlocked }) {
  return (
    <div className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl transition-all duration-300 ${unlocked ? 'bg-zinc-50 border border-zinc-200 hover:bg-white hover:shadow-xs' : 'bg-zinc-50/50 opacity-45 grayscale'}`}>
      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl ${unlocked ? color : 'bg-zinc-200'}`}>
        {icon}
      </div>
      <span className="text-[10px] font-bold text-zinc-600 text-center leading-tight">{label}</span>
    </div>
  );
}

/* ─── Streak Dots ─── */
function StreakWeek({ days = [false, false, false, false, false, false, false] }) {
  const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return (
    <div className="flex items-center justify-center gap-2">
      {days.map((active, i) => (
        <div key={i} className="flex flex-col items-center gap-1">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold transition-all duration-500 ${active ? 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm' : 'bg-zinc-100 text-zinc-400 border border-zinc-200'}`}>
            {active ? '✓' : '·'}
          </div>
          <span className="text-[9px] text-zinc-500 font-medium">{labels[i]}</span>
        </div>
      ))}
    </div>
  );
}

function computeWeeklyStreak(activities = []) {
  const days = [false, false, false, false, false, false, false];
  const now = new Date();
  const dayOfWeek = (now.getDay() + 6) % 7;
  const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek);
  for (const act of activities) {
    const dt = new Date(act.createdAt);
    if (dt >= startOfWeek) {
      const idx = (dt.getDay() + 6) % 7;
      days[idx] = true;
    }
  }
  const count = days.filter(Boolean).length;
  return { days, count };
}

/* ─── Main Dashboard ─── */
export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeFeature, setActiveFeature] = useState(0);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showWizardModal, setShowWizardModal] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const load = useCallback(async () => {
    try {
      const [nba, roadmap, recs, profile, activities] = await Promise.allSettled([
        api.get('/next-best-action'),
        api.get('/roadmap'),
        api.get('/careers/recommendations'),
        api.get('/profile'),
        api.get('/activities/me?limit=10'),
      ]);
      setData({
        nba: nba.status === 'fulfilled' ? nba.value.data.data?.nextBestAction : null,
        roadmap: roadmap.status === 'fulfilled' ? roadmap.value.data.data?.roadmap : null,
        recs: recs.status === 'fulfilled' ? recs.value.data.data?.recommendation : null,
        profile: profile.status === 'fulfilled' ? profile.value.data.data?.profile : null,
        activities: activities.status === 'fulfilled' ? activities.value.data.data?.activities || [] : [],
      });
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const t = setInterval(() => setActiveFeature(p => (p + 1) % 5), 3000);
    return () => clearInterval(t);
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center min-h-[70vh]">
      <div className="relative">
        <div className="w-16 h-16 border-4 border-zinc-200 rounded-full" />
        <div className="absolute inset-0 w-16 h-16 border-4 border-transparent border-t-emerald-600 rounded-full animate-spin" />
      </div>
    </div>
  );

  const progress = data?.roadmap?.overallProgress || 0;
  const completed = data?.roadmap?.nodes?.filter(n => n.status === 'completed').length || 0;
  const inProgress = data?.roadmap?.nodes?.filter(n => n.status === 'in_progress').length || 0;
  const total = data?.roadmap?.nodes?.length || 0;
  const fitScore = data?.recs?.planA?.fitScores?.overall || 0;
  const greeting = currentTime.getHours() < 12 ? 'Good Morning' : currentTime.getHours() < 17 ? 'Good Afternoon' : 'Good Evening';
  const weeklyStreak = computeWeeklyStreak(data?.activities || []);

  const features = [
    { icon: '🎯', label: 'Career AI', desc: 'Profile career matching', to: '/dashboard/careers/recommendations', gradient: 'from-emerald-600 to-teal-600' },
    { icon: '🗺️', label: 'Roadmap', desc: 'Your learning path', to: '/dashboard/roadmap', gradient: 'from-amber-500 to-orange-600' },
    { icon: '📚', label: 'Courses', desc: 'Top courses & colleges', to: '/dashboard/education', gradient: 'from-teal-600 to-emerald-600' },
    { icon: '🤖', label: 'AI Agent', desc: 'Chat with career AI', to: '/dashboard/ai-community', gradient: 'from-emerald-600 to-green-600' },
    { icon: '💼', label: 'Readiness', desc: 'Projects & internships', to: '/dashboard/career-readiness', gradient: 'from-orange-500 to-amber-600' },
  ];

  const handleWizardSuccess = async (newRoadmap) => {
    setShowWizardModal(false);
    setData((prev) => ({ ...(prev || {}), roadmap: newRoadmap }));
    try {
      const { data: nbaRes } = await nbaAPI.get();
      setData((prev) => ({ ...(prev || {}), nba: nbaRes?.data?.nextBestAction || prev?.nba }));
    } catch {}
  };

  return (
    <>
      {showWizardModal && (
        <RoadmapWizard
          isModal
          profile={data?.profile}
          existingRoadmap={data?.roadmap}
          mode={data?.roadmap ? 'regenerate' : 'create'}
          onSuccess={handleWizardSuccess}
          onCancel={() => setShowWizardModal(false)}
        />
      )}
      <div className="space-y-6 max-w-[1400px] relative">
        {/* ═══ GREETING HERO ═══ */}
        <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 lg:p-10 border border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 via-white to-amber-50/40 shadow-xs">
          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 flex items-center justify-center text-2xl font-black text-white shadow-sm">
                  {user?.name?.[0] || '?'}
                </div>
                <div>
                  <p className="text-zinc-500 text-sm font-medium">{greeting},</p>
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-zinc-900 tracking-tight">{user?.name}</h1>
                </div>
              </div>
              <p className="text-zinc-500 text-sm sm:ml-[70px]">
                {currentTime.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                <span className="mx-2 text-zinc-300">•</span>
                <span className="text-emerald-700 font-semibold">Level {Math.floor(completed / 2) + 1} Learner</span>
              </p>
            </div>

            <div className="flex gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => setShowWizardModal(true)}
                className="px-5 py-2.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-xs transition-all"
              >
                {data?.roadmap ? '↻ Update My Roadmap' : '🚀 Create My Roadmap'}
              </button>
              {!data?.profile?.onboardingCompleted && (
                <Link to="/dashboard/onboarding"
                  className="px-5 py-2.5 rounded-xl font-bold text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 shadow-xs transition-all">
                  Complete Profile →
                </Link>
              )}
              <Link to="/dashboard/profile"
                className="px-5 py-2.5 rounded-xl font-bold text-sm text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 transition-all">
                Edit Profile
              </Link>
              <Link to="/dashboard/roadmap"
                className="px-5 py-2.5 rounded-xl font-bold text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-all">
                My Roadmap →
              </Link>
            </div>
          </div>

          {/* Stats Row */}
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 mt-8">
            {[
              { label: 'Fit Score', value: fitScore, suffix: '%', icon: '🎯', accent: 'text-emerald-700' },
              { label: 'Progress', value: progress, suffix: '%', icon: '📈', accent: 'text-teal-700' },
              { label: 'Completed', value: completed, suffix: `/${total}`, icon: '✅', accent: 'text-amber-600' },
              { label: 'Active Steps', value: inProgress, suffix: '', icon: '⚡', accent: 'text-zinc-900' },
            ].map((s, i) => (
              <div key={i} className="bg-white rounded-2xl p-4 border border-zinc-200/90 shadow-xs">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-lg">{s.icon}</span>
                  <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">{s.label}</span>
                </div>
                <p className={`text-2xl sm:text-3xl font-extrabold ${s.accent}`}>
                  <AnimCounter end={s.value} duration={1500} suffix={s.suffix} />
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* ═══ FEATURE STRIP ═══ */}
        <Glass delay={100} className="p-4 sm:p-5 overflow-hidden">
          <div className="flex items-center gap-3 overflow-x-auto scrollbar-none pb-1">
            {features.map((f, i) => (
              <Link key={i} to={f.to}
                className={`flex-shrink-0 flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 ${activeFeature === i ? `bg-gradient-to-r ${f.gradient} text-white shadow-sm` : 'bg-zinc-50 border border-zinc-200 text-zinc-700 hover:bg-zinc-100'}`}>
                <span className="text-xl">{f.icon}</span>
                <div className="text-left">
                  <p className="text-sm font-bold">{f.label}</p>
                  <p className={`text-[10px] ${activeFeature === i ? 'text-white/85' : 'text-zinc-500'}`}>{f.desc}</p>
                </div>
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-1.5 mt-3 ml-1">
            {features.map((_, i) => (
              <div key={i} className={`h-1 rounded-full transition-all duration-300 ${activeFeature === i ? 'w-6 bg-emerald-600' : 'w-1.5 bg-zinc-200'}`} />
            ))}
          </div>
        </Glass>

        {/* ═══ MAIN GRID ═══ */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">

            {/* Career Recommendation Card */}
            <Glass delay={200} className="p-6 sm:p-8">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-lg">🎯</div>
                  <div>
                    <h2 className="text-base font-extrabold text-zinc-900">Career Recommendation</h2>
                    <p className="text-[11px] text-zinc-500">Profile-based match for you</p>
                  </div>
                </div>
                <Link to="/dashboard/careers/recommendations" className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition-colors">View All →</Link>
              </div>
              {data?.recs?.planA?.career ? (
                <div className="relative overflow-hidden rounded-2xl p-5 sm:p-6 bg-emerald-50/70 border border-emerald-200">
                  <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <span className="text-xs font-bold text-emerald-800 bg-white border border-emerald-200 px-2.5 py-0.5 rounded-full">Plan A</span>
                        <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">{data.recs.planA.fitScores?.overall || 0}% Estimated Match</span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-extrabold text-zinc-900 mb-2">{data.recs.planA.career.title}</h3>
                      <p className="text-sm text-zinc-600 leading-relaxed line-clamp-2">{data.recs.planA.reasoning}</p>
                      <p className="text-[11px] text-amber-800 mt-2">{ESTIMATE_DISCLAIMER_TEXT}</p>
                    </div>
                    <Link to={`/dashboard/careers/${data.recs.planA.career.slug}`}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 transition-all whitespace-nowrap">
                      Explore →
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="text-center py-10">
                  <span className="text-5xl block mb-4">🎯</span>
                  <p className="text-zinc-500 text-sm mb-4">Complete onboarding to unlock career recommendations</p>
                  <Link to="/dashboard/onboarding" className="inline-block bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-emerald-700 transition-all">
                    Start Onboarding →
                  </Link>
                </div>
              )}
            </Glass>

            {/* Roadmap Card */}
            <Glass delay={300} className="p-6 sm:p-8">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-lg">🗺️</div>
                  <div>
                    <h2 className="text-base font-extrabold text-zinc-900">My Roadmap</h2>
                    <p className="text-[11px] text-zinc-500">{data?.roadmap?.title || 'No roadmap yet'}</p>
                  </div>
                </div>
                <Link to="/dashboard/roadmap" className="text-xs font-semibold text-amber-700 hover:text-amber-800">Open →</Link>
              </div>
              {data?.roadmap ? (
                <div className="space-y-6">
                  <div className="flex items-center gap-8">
                    <div className="relative flex-shrink-0">
                      <RingProgress value={progress} size={110} stroke={7} color="#059669" />
                    </div>
                    <div className="flex-1 space-y-3">
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: 'Done', value: completed, color: 'text-emerald-700', bg: 'bg-emerald-50 border border-emerald-200' },
                          { label: 'Active', value: inProgress, color: 'text-amber-700', bg: 'bg-amber-50 border border-amber-200' },
                          { label: 'Left', value: total - completed - inProgress, color: 'text-zinc-700', bg: 'bg-zinc-50 border border-zinc-200' },
                        ].map((s, i) => (
                          <div key={i} className={`${s.bg} rounded-xl p-3 text-center`}>
                            <p className={`text-xl font-extrabold ${s.color}`}>{s.value}</p>
                            <p className="text-[10px] text-zinc-500 font-medium">{s.label}</p>
                          </div>
                        ))}
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1.5">
                          <span className="text-zinc-500">Overall Progress</span>
                          <span className="font-bold text-emerald-700">{progress}%</span>
                        </div>
                        <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-[2000ms] ease-out"
                            style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #059669, #0d9488, #d97706)' }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {data.roadmap.nodes?.slice(0, 5).map((node, i) => (
                      <div key={i} className={`flex items-center gap-3 p-3 rounded-xl transition-all duration-300 ${node.status === 'completed' ? 'bg-emerald-50 border border-emerald-200' : node.status === 'in_progress' ? 'bg-amber-50 border border-amber-200' : 'bg-zinc-50 border border-zinc-200'}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${node.status === 'completed' ? 'bg-emerald-600 text-white' : node.status === 'in_progress' ? 'bg-amber-500 text-white' : 'bg-zinc-200 text-zinc-600'}`}>
                          {node.status === 'completed' ? '✓' : i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-zinc-900 truncate">{node.title}</p>
                          <p className="text-[11px] text-zinc-500 truncate">{node.description}</p>
                        </div>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${node.status === 'completed' ? 'bg-emerald-100 text-emerald-800' : node.status === 'in_progress' ? 'bg-amber-100 text-amber-800' : 'bg-white border border-zinc-200 text-zinc-600'}`}>
                          {node.status === 'completed' ? 'Done' : node.status === 'in_progress' ? 'Active' : 'Pending'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <span className="text-5xl block mb-3">🗺️</span>
                  <p className="text-zinc-500 text-sm mb-4">Create your personalized career &amp; study roadmap with stages, Plan A/B/C &amp; timetable</p>
                  <div className="flex items-center justify-center gap-3 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setShowWizardModal(true)}
                      className="inline-block bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-emerald-700 transition-all"
                    >
                      Create My Roadmap →
                    </button>
                    <Link to="/dashboard/roadmap" className="inline-block bg-zinc-100 text-zinc-700 px-5 py-3 rounded-xl font-bold text-sm hover:bg-zinc-200 transition-all">
                      Open Roadmap Page
                    </Link>
                  </div>
                </div>
              )}
            </Glass>

            {/* Next Best Action Engine */}
            <NextBestActionPanel
              nba={data?.nba}
              onUpdate={(nextNba) => setData((prev) => ({ ...(prev || {}), nba: nextNba }))}
            />

            {/* Activity Feed */}
            <Glass delay={400} className="p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-lg">📋</div>
                <div>
                  <h2 className="text-base font-extrabold text-zinc-900">Recent Activity</h2>
                  <p className="text-[11px] text-zinc-500">Your latest actions</p>
                </div>
              </div>
              {data?.activities?.length > 0 ? (
                <div className="space-y-2">
                  {data.activities.slice(0, 5).map((act, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-zinc-50 hover:bg-zinc-100/80 transition-all">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm flex-shrink-0 ${act.category === 'login' ? 'bg-emerald-100 text-emerald-700' : act.category === 'roadmap' ? 'bg-teal-100 text-teal-700' : act.category === 'career' ? 'bg-amber-100 text-amber-700' : 'bg-zinc-200 text-zinc-600'}`}>
                        {act.category === 'login' ? '🔑' : act.category === 'roadmap' ? '🗺️' : act.category === 'career' ? '💼' : '⚙️'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-zinc-900 truncate">{act.action}</p>
                      </div>
                      <span className="text-[11px] text-zinc-500 flex-shrink-0">{new Date(act.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-zinc-500 text-sm text-center py-4">No activity yet</p>
              )}
            </Glass>
          </div>

          {/* Right Column */}
          <div className="space-y-6">

            {/* Quick Actions Grid */}
            <Glass delay={200} className="p-5">
              <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4">Quick Actions</h2>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { icon: '🎯', label: 'Careers', to: '/dashboard/careers' },
                  { icon: '📚', label: 'Education', to: '/dashboard/education' },
                  { icon: '🤖', label: 'AI Agent', to: '/dashboard/ai-community' },
                  { icon: '📄', label: 'Resume', to: '/dashboard/resume-interview' },
                  { icon: '🗺️', label: 'Roadmap', to: '/dashboard/roadmap' },
                  { icon: '📊', label: 'Compare', to: '/dashboard/careers/compare' },
                ].map((item, i) => (
                  <Link key={i} to={item.to}
                    className="group p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200 hover:bg-emerald-50/60 hover:border-emerald-300 transition-all duration-200">
                    <span className="text-2xl block mb-1">{item.icon}</span>
                    <span className="text-xs font-bold text-zinc-800 group-hover:text-emerald-800 transition-colors">{item.label}</span>
                  </Link>
                ))}
              </div>
            </Glass>

            {/* Streak Card */}
            <Glass delay={250} className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-xl">🔥</span>
                <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Weekly Activity</h2>
              </div>
              <div className="text-center mb-4">
                <p className="text-4xl font-extrabold text-zinc-900"><AnimCounter end={weeklyStreak.count} duration={1000} /></p>
                <p className="text-xs text-zinc-500 mt-1">active {weeklyStreak.count === 1 ? 'day' : 'days'} this week</p>
              </div>
              <StreakWeek days={weeklyStreak.days} />
            </Glass>

            {/* Achievements */}
            <Glass delay={300} className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-xl">🏆</span>
                <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Achievements</h2>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                <Badge icon="🌟" label="First Login" color="bg-amber-100" unlocked={!!user} />
                <Badge icon="📝" label="Profile Done" color="bg-teal-100" unlocked={!!data?.profile?.onboardingCompleted} />
                <Badge icon="🎯" label="Career Pick" color="bg-emerald-100" unlocked={!!data?.recs} />
                <Badge icon="🗺️" label="Roadmap" color="bg-emerald-100" unlocked={!!data?.roadmap} />
                <Badge icon="⚡" label="Quick Start" color="bg-amber-100" unlocked={completed >= 1} />
                <Badge icon="🔥" label="5-Day Week" color="bg-orange-100" unlocked={weeklyStreak.count >= 5} />
                <Badge icon="💎" label="Pro Learner" color="bg-rose-100" unlocked={completed >= 3} />
                <Badge icon="👑" label="Champion" color="bg-yellow-100" unlocked={progress >= 80} />
              </div>
            </Glass>

            {/* Motivational Quote */}
            <Glass delay={350} className="p-6 bg-gradient-to-br from-emerald-50/80 via-white to-amber-50/40">
              <span className="text-2xl block mb-3">💡</span>
              <p className="text-sm text-zinc-700 leading-relaxed italic mb-3">&quot;The future belongs to those who learn more skills and combine them in creative ways.&quot;</p>
              <p className="text-xs text-zinc-500 font-medium">— Robert Greene</p>
            </Glass>

            {/* Profile Completion */}
            <Glass delay={400} className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xl">📊</span>
                <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Profile Strength</h2>
              </div>
              {(() => {
                let filled = 0, total2 = 8;
                if (data?.profile?.educationLevel) filled++;
                if (data?.profile?.interests?.length) filled++;
                if (data?.profile?.skills?.length) filled++;
                if (data?.profile?.careerGoals?.dreamJob) filled++;
                if (data?.profile?.budget) filled++;
                if (data?.profile?.location?.city) filled++;
                if (data?.roadmap) filled++;
                if (data?.profile?.onboardingCompleted) filled++;
                const pct = Math.round((filled / total2) * 100);
                return (
                  <div>
                    <div className="flex items-end justify-between mb-2">
                      <span className="text-2xl font-extrabold text-zinc-900">{pct}%</span>
                      <span className="text-xs text-zinc-500">{filled}/{total2} sections</span>
                    </div>
                    <div className="h-2 bg-zinc-100 rounded-full overflow-hidden mb-3">
                      <div className="h-full rounded-full transition-all duration-[2000ms]" style={{ width: `${pct}%`, background: pct >= 70 ? '#059669' : pct >= 40 ? '#d97706' : '#dc2626' }} />
                    </div>
                    <Link to="/dashboard/profile" className="block text-center text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition-colors py-2 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100">
                      {pct < 100 ? 'Complete Profile →' : 'Edit Profile →'}
                    </Link>
                  </div>
                );
              })()}
            </Glass>
          </div>
        </div>
      </div>
    </>
  );
}
