import { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import api from '../../api/axios';

/* ═══ ANIMATED COUNTER ═══ */
function Counter({ end, suffix = '', duration = 2000 }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const started = useRef(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started.current) {
        started.current = true;
        const start = performance.now();
        const step = (now) => {
          const p = Math.min((now - start) / duration, 1);
          setCount(Math.floor(p * end));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    }, { threshold: 0.3 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [end, duration]);
  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>;
}

/* ═══ SCROLL REVEAL ═══ */
function Reveal({ children, className = '', delay = 0 }) {
  const [show, setShow] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShow(true); obs.disconnect(); } }, { threshold: 0.06 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return (
    <div ref={ref} className={`transition-all duration-[800ms] cubic-bezier(0.16,1,0.3,1) ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}>{children}</div>
  );
}

/* ═══ 3D TILT CARD ═══ */
function TiltCard({ children, className = '' }) {
  const ref = useRef(null);
  const [t, setT] = useState('');
  const move = (e) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    setT(`perspective(800px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg) scale(1.01)`);
  };
  return (
    <div ref={ref} className={`transition-transform duration-300 ease-out ${className}`} style={{ transform: t }}
      onMouseMove={move} onMouseLeave={() => setT('')}>{children}</div>
  );
}

/* ═══ PARTICLE FIELD ═══ */
function Particles({ count = 20 }) {
  const p = useMemo(() => Array.from({ length: count }, (_, i) => ({
    id: i, x: Math.random() * 100, y: Math.random() * 100,
    s: 1 + Math.random() * 2, d: 5 + Math.random() * 10, dl: Math.random() * 6,
  })), [count]);
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {p.map(i => (
        <div key={i.id} className="absolute bg-white rounded-full" style={{
          left: `${i.x}%`, top: `${i.y}%`, width: i.s, height: i.s, opacity: 0.1 + Math.random() * 0.15,
          animation: `mDrift ${i.d}s ease-in-out ${i.dl}s infinite`,
        }} />
      ))}
    </div>
  );
}

/* ═══ RING PROGRESS ═══ */
function RingProgress({ value, size = 100, stroke = 6, color = '#0d9488', label }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (value / 100) * c;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(0,0,0,0.08)" strokeWidth={stroke} />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
            strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
            className="transition-all duration-[2000ms] ease-out" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-lg font-black text-zinc-900">{value}%</span>
        </div>
      </div>
      {label && <span className="text-[10px] text-zinc-500 font-medium">{label}</span>}
    </div>
  );
}

/* ═══ MAIN ═══ */
export default function MentorDashboard() {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/mentor/students').then(({ data }) => setStudents(data.data.students || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const avgProgress = students.length ? Math.round(students.reduce((a, s) => a + (s.progress || 0), 0) / students.length) : 0;
  const activeStudents = students.filter(s => (s.progress || 0) > 0).length;
  const topStudents = [...students].sort((a, b) => (b.progress || 0) - (a.progress || 0)).slice(0, 6);
  const completedStudents = students.filter(s => (s.progress || 0) >= 80).length;
  const needsHelp = students.filter(s => (s.progress || 0) > 0 && (s.progress || 0) < 25).length;

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center">
        <div className="w-16 h-16 bg-teal-50 border border-teal-200 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4">🧑‍🏫</div>
        <p className="text-sm font-semibold text-zinc-500">Loading your mentor dashboard...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 max-w-[1400px] relative">
      {/* ═══ HERO ═══ */}
      <Reveal>
        <div className="relative rounded-3xl overflow-hidden border border-teal-200/80 bg-gradient-to-br from-teal-50 via-white to-emerald-50 shadow-xs">
          <div className="relative z-10 p-8 lg:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div>
              <div className="inline-flex items-center gap-2 bg-teal-100/80 border border-teal-200 rounded-full px-4 py-1.5 mb-4">
                <span className="h-2 w-2 rounded-full bg-teal-600" />
                <span className="text-xs font-semibold text-teal-800">Mentor Dashboard Active</span>
              </div>
              <h1 className="text-3xl lg:text-4xl font-black text-zinc-900 mb-2 leading-[1.1] tracking-tight">
                Welcome back, <span className="text-teal-700">{user?.name}!</span>
              </h1>
              <p className="text-zinc-600 text-base max-w-lg">Guide students, track their growth, and support the next generation of leaders.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/dashboard/students" className="inline-flex items-center gap-2 bg-white hover:bg-zinc-50 border border-zinc-200 text-zinc-800 px-5 py-3 rounded-2xl font-bold text-sm shadow-xs transition-all">
                View Students
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
              </Link>
              <Link to="/dashboard/ai-community" className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-5 py-3 rounded-2xl font-bold text-sm shadow-sm transition-all">
                AI Coach
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
              </Link>
            </div>
          </div>
        </div>
      </Reveal>

      {/* ═══ STATS ═══ */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Students', value: students.length, icon: '🎓', iconBg: 'bg-zinc-100 text-zinc-800', sub: 'Assigned' },
          { label: 'Active Learners', value: activeStudents, icon: '🔥', iconBg: 'bg-emerald-50 text-emerald-700', sub: 'In progress' },
          { label: 'Avg Progress', value: avgProgress, suffix: '%', icon: '📊', iconBg: 'bg-teal-50 text-teal-700', sub: 'Overall' },
          { label: 'Needs Help', value: needsHelp, icon: '⚡', iconBg: 'bg-amber-50 text-amber-700', sub: 'Below 25%' },
        ].map((stat, i) => (
          <Reveal key={i} delay={i * 80}>
            <TiltCard>
              <div className="relative bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all group cursor-default">
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-11 h-11 ${stat.iconBg} rounded-xl flex items-center justify-center text-xl`}>{stat.icon}</div>
                  <span className="text-[10px] font-bold text-zinc-500 bg-zinc-100 px-2.5 py-0.5 rounded-full">{stat.sub}</span>
                </div>
                <p className="text-2xl font-black text-zinc-900 mb-0.5"><Counter end={stat.value} suffix={stat.suffix || ''} /></p>
                <p className="text-xs text-zinc-500 font-medium">{stat.label}</p>
              </div>
            </TiltCard>
          </Reveal>
        ))}
      </div>

      {/* ═══ MAIN GRID ═══ */}
      <div className="grid lg:grid-cols-3 gap-6">

        {/* ═══ STUDENTS LIST ═══ */}
        <Reveal delay={100} className="lg:col-span-2">
          <div className="relative bg-white border border-zinc-200 rounded-3xl p-6 lg:p-8 shadow-xs">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-black text-zinc-900">My Students</h2>
                <p className="text-sm text-zinc-500 mt-1">Guide and monitor their progress</p>
              </div>
              <Link to="/dashboard/students" className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:text-teal-800 bg-teal-50 hover:bg-teal-100 px-4 py-2 rounded-xl transition-all border border-teal-200">
                View All
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
              </Link>
            </div>

            {students.length === 0 ? (
              <div className="text-center py-14">
                <div className="w-20 h-20 bg-teal-50 border border-teal-200 rounded-3xl flex items-center justify-center text-4xl mx-auto mb-5">📚</div>
                <h3 className="text-xl font-black text-zinc-900 mb-2">No students yet</h3>
                <p className="text-zinc-500 mb-6 max-w-md mx-auto text-sm">Students will appear here once they are assigned to you.</p>
                <Link to="/dashboard/students" className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-6 py-3 rounded-2xl font-bold text-sm transition-all">
                  View Students
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {topStudents.map((student, i) => (
                  <Link key={i} to={`/dashboard/students/${student._id}`} className="group flex items-center gap-4 p-4 rounded-2xl hover:bg-zinc-50 transition-all border border-transparent hover:border-zinc-200">
                    <div className="relative">
                      <div className="w-12 h-12 bg-teal-50 border border-teal-200 rounded-xl flex items-center justify-center text-teal-800 font-bold text-lg">
                        {student.name?.[0] || '?'}
                      </div>
                      {i === 0 && students.length > 1 && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-amber-500 rounded-full flex items-center justify-center text-[10px] shadow">🏆</div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-zinc-900 truncate">{student.name}</h4>
                        {i === 0 && students.length > 1 && <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">Top Performer</span>}
                      </div>
                      <p className="text-xs text-zinc-500 mt-0.5">{student.interest || 'Interest not set'} • {student.class || 'Class not set'}</p>
                    </div>
                    <div className="text-right min-w-[100px]">
                      <div className="flex items-center justify-end gap-1.5 mb-1.5">
                        <span className="text-sm font-bold text-zinc-800">{student.progress || 0}%</span>
                        {(student.progress || 0) >= 75 && <span className="text-xs">🔥</span>}
                      </div>
                      <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-700" style={{
                          width: `${student.progress || 0}%`,
                          background: (student.progress || 0) >= 75 ? '#059669' : (student.progress || 0) >= 40 ? '#0d9488' : '#d97706'
                        }} />
                      </div>
                    </div>
                  </Link>
                ))}
                {students.length > 6 && (
                  <Link to="/dashboard/students" className="flex items-center justify-center py-3 text-sm font-bold text-teal-700 hover:bg-zinc-50 rounded-xl transition-all">
                    +{students.length - 6} more students
                  </Link>
                )}
              </div>
            )}
          </div>
        </Reveal>

        {/* ═══ RIGHT COLUMN ═══ */}
        <div className="space-y-6">

          {/* ═══ QUICK ACTIONS ═══ */}
          <Reveal delay={200}>
            <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs">
              <h2 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest mb-4">Quick Actions</h2>
              <div className="space-y-2.5">
                {[
                  { icon: '📋', label: 'My Notes & Reviews', desc: 'Notes given to students', to: '/dashboard/reviews', bg: 'bg-teal-50/70 border-teal-200/80', iconBg: 'bg-teal-600' },
                  { icon: '🎓', label: 'Student Directory', desc: 'Inspect student roadmaps', to: '/dashboard/students', bg: 'bg-zinc-50 border-zinc-200', iconBg: 'bg-zinc-700' },
                  { icon: '🤖', label: 'AI Career Coach', desc: 'Prepare guidance & resources', to: '/dashboard/ai-community', bg: 'bg-emerald-50/70 border-emerald-200/80', iconBg: 'bg-emerald-600' },
                  { icon: '📚', label: 'Education Hub', desc: 'Courses, colleges & schemes', to: '/dashboard/education', bg: 'bg-amber-50/70 border-amber-200/80', iconBg: 'bg-amber-600' },
                ].map((item) => (
                  <Link key={item.to} to={item.to} className={`group flex items-center gap-3 p-3.5 rounded-xl border ${item.bg} hover:shadow-xs transition-all`}>
                    <div className={`w-10 h-10 ${item.iconBg} rounded-lg flex items-center justify-center text-lg text-white`}>{item.icon}</div>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-bold text-zinc-900 block">{item.label}</span>
                      <span className="text-[11px] text-zinc-500">{item.desc}</span>
                    </div>
                    <svg className="w-4 h-4 text-zinc-400 group-hover:text-zinc-700 group-hover:translate-x-0.5 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                  </Link>
                ))}
              </div>
            </div>
          </Reveal>

          {/* ═══ MENTOR TIP ═══ */}
          <Reveal delay={300}>
            <div className="relative rounded-3xl overflow-hidden border border-teal-200 bg-gradient-to-br from-teal-50 via-white to-emerald-50 p-6 shadow-xs">
              <div className="w-11 h-11 bg-white border border-teal-200 rounded-xl flex items-center justify-center text-xl mb-4 shadow-xs">🎯</div>
              <h3 className="text-lg font-black text-zinc-900 mb-2">Mentor Tip</h3>
              <p className="text-sm text-zinc-600 leading-relaxed mb-5">Schedule weekly check-ins with your students. Consistent guidance helps them stay on track and builds lasting mentor-student relationships.</p>
              <div className="flex gap-2">
                <Link to="/dashboard/students" className="inline-flex items-center gap-1.5 bg-white border border-zinc-200 text-zinc-800 px-4 py-2 rounded-xl text-xs font-bold hover:bg-zinc-50 transition-all">
                  View Students
                </Link>
                <Link to="/dashboard/ai-community" className="inline-flex items-center gap-1.5 bg-teal-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-teal-700 transition-all">
                  AI Coach
                </Link>
              </div>
            </div>
          </Reveal>

          {/* ═══ PROGRESS OVERVIEW ═══ */}
          <Reveal delay={400}>
            <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs">
              <h2 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest mb-6">Progress Overview</h2>

              <div className="flex justify-center mb-6">
                <RingProgress value={avgProgress} size={120} stroke={8} color="#0d9488" label="Average" />
              </div>

              <div className="space-y-4">
                {[
                  { label: 'Excellent (>75%)', count: completedStudents, total: students.length, color: 'bg-emerald-600', textColor: 'text-emerald-700' },
                  { label: 'Growing (25-75%)', count: students.filter(s => (s.progress || 0) >= 25 && (s.progress || 0) < 75).length, total: students.length, color: 'bg-teal-600', textColor: 'text-teal-700' },
                  { label: 'Needs Help (<25%)', count: needsHelp, total: students.length, color: 'bg-amber-500', textColor: 'text-amber-700' },
                ].map((item, i) => (
                  <div key={i}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs text-zinc-600 font-medium">{item.label}</span>
                      <span className={`text-xs font-bold ${item.textColor}`}>{item.count}/{item.total}</span>
                    </div>
                    <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                      <div className={`h-full ${item.color} rounded-full transition-all duration-1000`}
                        style={{ width: `${item.total ? (item.count / item.total * 100) : 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}