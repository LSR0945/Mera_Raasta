import { useState, useEffect, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../contexts/LanguageContext';
import Logo from '../common/Logo';
import { careerAPI } from '../../api/career';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { lang, toggleLanguage, t } = useLanguage();
  const [sidebar, setSidebar] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const searchRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const role = user?.role || 'student';

  const STUDENT_NAV = [
    { to: '/dashboard', label: t('dashboard'), icon: '🏠', exact: true },
    { to: '/dashboard/careers', label: t('careers'), icon: '🎯' },
    { to: '/dashboard/careers/recommendations', label: t('recommendations'), icon: '⭐' },
    { to: '/dashboard/education', label: t('education'), icon: '📚' },
    { to: '/dashboard/roadmap', label: t('roadmap'), icon: '🗺️' },
    { to: '/dashboard/teachers', label: 'Verified Teachers', icon: '👩‍🏫' },
    { to: '/dashboard/nearby-colleges', label: 'Nearby Colleges', icon: '🏛️' },
    { to: '/dashboard/career-readiness', label: t('careerReadiness'), icon: '💼' },
    { to: '/dashboard/resume-interview', label: t('resumeInterview'), icon: '📄' },
    { to: '/dashboard/ai-community', label: t('aiCoach'), icon: '🤖' },
    { to: '/dashboard/safety-report', label: 'Safety Report', icon: '🛡️' },
    { to: '/dashboard/profile', label: t('profile'), icon: '👤' },
  ];

  const PARENT_NAV = [
    { to: '/dashboard', label: t('dashboard'), icon: '🏠', exact: true },
    { to: '/dashboard/children', label: t('myChildren'), icon: '👶' },
    { to: '/dashboard/children/progress', label: t('progressReports'), icon: '📊' },
    { to: '/dashboard/education', label: t('education'), icon: '📚' },
    { to: '/dashboard/ai-community', label: t('aiCoach'), icon: '🤖' },
    { to: '/dashboard/safety-report', label: 'Safety Report', icon: '🛡️' },
    { to: '/dashboard/profile', label: t('profile'), icon: '👤' },
  ];

  const MENTOR_NAV = [
    { to: '/dashboard', label: t('dashboard'), icon: '🏠', exact: true },
    { to: '/dashboard/students', label: t('myStudents'), icon: '🎓' },
    { to: '/dashboard/reviews', label: t('reviews'), icon: '⭐' },
    { to: '/dashboard/education', label: t('education'), icon: '📚' },
    { to: '/dashboard/ai-community', label: t('aiCoach'), icon: '🤖' },
    { to: '/dashboard/profile', label: t('profile'), icon: '👤' },
  ];

  const STUDENT_BOTTOM_NAV = [
    { to: '/dashboard', label: t('dashboard'), icon: '🏠', exact: true },
    { to: '/dashboard/careers', label: t('careers'), icon: '🎯' },
    { to: '/dashboard/roadmap', label: t('roadmap'), icon: '🗺️' },
    { to: '/dashboard/ai-community', label: t('aiCoach'), icon: '🤖' },
    { to: '/dashboard/profile', label: t('profile'), icon: '👤' },
  ];

  const PARENT_BOTTOM_NAV = [
    { to: '/dashboard', label: t('dashboard'), icon: '🏠', exact: true },
    { to: '/dashboard/children', label: t('myChildren'), icon: '👶' },
    { to: '/dashboard/children/progress', label: t('progressReports'), icon: '📊' },
    { to: '/dashboard/ai-community', label: t('aiCoach'), icon: '🤖' },
    { to: '/dashboard/profile', label: t('profile'), icon: '👤' },
  ];

  const MENTOR_BOTTOM_NAV = [
    { to: '/dashboard', label: t('dashboard'), icon: '🏠', exact: true },
    { to: '/dashboard/students', label: t('myStudents'), icon: '🎓' },
    { to: '/dashboard/reviews', label: t('reviews'), icon: '⭐' },
    { to: '/dashboard/ai-community', label: t('aiCoach'), icon: '🤖' },
    { to: '/dashboard/profile', label: t('profile'), icon: '👤' },
  ];

  const TEACHER_NAV = [
    { to: '/dashboard', label: t('dashboard'), icon: '🏠', exact: true },
    { to: '/dashboard/teacher/enrollments', label: 'Demos & Enrollments', icon: '📩' },
    { to: '/dashboard/teacher/classroom', label: 'Classroom & Students', icon: '🏫' },
    { to: '/dashboard/teacher/profile', label: 'Teacher Profile & Docs', icon: '👩‍🏫' },
    { to: '/dashboard/teachers', label: 'Teacher Directory', icon: '📋' },
    { to: '/dashboard/safety-report', label: 'Safety Report', icon: '🛡️' },
    { to: '/dashboard/profile', label: t('profile'), icon: '👤' },
  ];

  const ADMIN_NAV = [
    { to: '/dashboard/admin', label: 'Super Admin Control', icon: '🛡️' },
    { to: '/dashboard/teachers', label: 'Public Teacher View', icon: '👩‍🏫' },
    { to: '/dashboard/profile', label: t('profile'), icon: '👤' },
  ];

  const TEACHER_BOTTOM_NAV = [
    { to: '/dashboard', label: t('dashboard'), icon: '🏠', exact: true },
    { to: '/dashboard/teacher/profile', label: 'My Profile', icon: '👩‍🏫' },
    { to: '/dashboard/teachers', label: 'Directory', icon: '📋' },
    { to: '/dashboard/profile', label: t('profile'), icon: '👤' },
  ];

  const ADMIN_BOTTOM_NAV = [
    { to: '/dashboard/admin', label: 'Admin', icon: '🛡️' },
    { to: '/dashboard/teachers', label: 'Teachers', icon: '👩‍🏫' },
    { to: '/dashboard/profile', label: t('profile'), icon: '👤' },
  ];

  const NAV_MAP = { student: STUDENT_NAV, parent: PARENT_NAV, mentor: MENTOR_NAV, teacher: TEACHER_NAV, admin: ADMIN_NAV };
  const BOTTOM_NAV_MAP = { student: STUDENT_BOTTOM_NAV, parent: PARENT_BOTTOM_NAV, mentor: MENTOR_BOTTOM_NAV, teacher: TEACHER_BOTTOM_NAV, admin: ADMIN_BOTTOM_NAV };
  const ROLE_CONFIG = {
    student: {
      gradient: 'from-emerald-600 to-teal-600',
      activeBg: 'bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200/80',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      accentBg: '#059669',
      labelEn: 'Student',
    },
    parent: {
      gradient: 'from-amber-500 to-orange-600',
      activeBg: 'bg-amber-50 text-amber-800 font-semibold border border-amber-200/80',
      badge: 'bg-amber-50 text-amber-700 border-amber-200',
      accentBg: '#d97706',
      labelEn: 'Parent',
    },
    mentor: {
      gradient: 'from-teal-600 to-emerald-600',
      activeBg: 'bg-teal-50 text-teal-800 font-semibold border border-teal-200/80',
      badge: 'bg-teal-50 text-teal-700 border-teal-200',
      accentBg: '#0d9488',
      labelEn: 'Mentor',
    },
    teacher: {
      gradient: 'from-emerald-600 to-teal-700',
      activeBg: 'bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200/80',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      accentBg: '#059669',
      labelEn: 'Teacher',
    },
    admin: {
      gradient: 'from-zinc-800 to-zinc-900',
      activeBg: 'bg-zinc-100 text-zinc-900 font-semibold border border-zinc-300',
      badge: 'bg-zinc-100 text-zinc-900 border-zinc-300',
      accentBg: '#18181b',
      labelEn: 'Super Admin',
    },
  };

  const nav = NAV_MAP[role] || STUDENT_NAV;
  const bottomNav = BOTTOM_NAV_MAP[role] || STUDENT_BOTTOM_NAV;
  const config = ROLE_CONFIG[role] || ROLE_CONFIG.student;

  const isActive = (item) => {
    if (item.exact) return location.pathname === item.to;
    return location.pathname.startsWith(item.to);
  };

  const activeItem = nav.find((item) => isActive(item));

  useEffect(() => { setSearchOpen(false); setSearchQuery(''); }, [location.pathname]);

  useEffect(() => {
    const handleClick = (e) => { if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false); };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleSearch = async (q) => {
    setSearchQuery(q);
    if (q.length < 2) { setSearchResults([]); return; }
    setSearching(true);
    try {
      const { data } = await careerAPI.getAll({ search: q, limit: 10 });
      setSearchResults(data.data.careers || []);
      setSearchOpen(true);
    } catch { setSearchResults([]); } finally { setSearching(false); }
  };

  const handleLogout = async () => { await logout(); setShowLogoutConfirm(false); navigate('/'); };

  return (
    <div className="min-h-screen bg-zinc-50/70 text-zinc-900 flex">
      {/* ═══ SIDEBAR ═══ */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-[264px] bg-white border-r border-zinc-200/90 flex flex-col transform transition-all duration-300 lg:translate-x-0 ${sidebar ? 'translate-x-0 shadow-2xl' : '-translate-x-full'} lg:sticky lg:top-0 lg:h-screen lg:shadow-none`}>

        <div className="px-5 h-16 flex items-center justify-between border-b border-zinc-100 shrink-0">
          <Logo size="default" />
          <button onClick={() => setSidebar(false)} aria-label="Close menu" className="lg:hidden p-1.5 rounded-xl hover:bg-zinc-100 text-zinc-500 hover:text-zinc-900 transition-all">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="px-3.5 pt-4 pb-3 shrink-0">
          <div className={`relative p-3.5 rounded-2xl bg-gradient-to-br ${config.gradient} text-white overflow-hidden shadow-sm`}>
            <div className="absolute top-0 right-0 w-24 h-24 bg-white/15 rounded-full -translate-y-8 translate-x-8 blur-xl" />
            <div className="relative z-10 flex items-center gap-3">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-xl object-cover ring-2 ring-white/40 shadow" />
              ) : (
                <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center text-white font-extrabold text-base ring-2 ring-white/30">
                  {user?.name?.[0] || '?'}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm truncate">{user?.name}</p>
                <span className="inline-block px-2 py-0.5 bg-white/20 backdrop-blur-sm rounded-md text-[10px] font-bold uppercase tracking-wider">{config.labelEn}</span>
              </div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-1.5 space-y-1 overflow-y-auto">
          {nav.map((item) => {
            const active = isActive(item);
            return (
              <Link key={item.to} to={item.to} onClick={() => setSidebar(false)}
                className={`group relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] transition-all duration-150 ${
                  active ? config.activeBg : 'text-zinc-600 font-medium hover:bg-zinc-100 hover:text-zinc-900'
                }`}>
                <span className={`text-base transition-transform duration-150 ${active ? 'scale-105' : 'group-hover:scale-105'}`}>{item.icon}</span>
                <span className="flex-1 truncate">{item.label}</span>
                {active && <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: config.accentBg }} />}
              </Link>
            );
          })}
        </nav>

        <div className="px-3 pb-4 pt-3 border-t border-zinc-100 shrink-0 space-y-1">
          <button onClick={toggleLanguage}
            className="w-full flex items-center gap-3 px-3.5 py-2 text-[13px] font-medium text-emerald-700 hover:bg-emerald-50 rounded-xl transition-all group">
            <span className="text-base">🌐</span>
            <span className="flex-1 text-left">{lang === 'hi' ? 'Switch to English' : 'हिंदी में बदलें'}</span>
            <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">{lang === 'hi' ? 'EN' : 'HI'}</span>
          </button>
          <Link to="/" onClick={() => setSidebar(false)}
            className="w-full flex items-center gap-3 px-3.5 py-2 text-[13px] font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 rounded-xl transition-all">
            <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
            </svg>
            {lang === 'hi' ? 'होम पेज' : 'Back to Home'}
          </Link>
          <button onClick={() => setShowLogoutConfirm(true)}
            className="w-full flex items-center gap-3 px-3.5 py-2 text-[13px] font-medium text-red-600 hover:bg-red-50 rounded-xl transition-all">
            <span className="text-base">🚪</span>
            <span>{t('logout')}</span>
          </button>
        </div>
      </aside>

      {sidebar && <div className="fixed inset-0 bg-zinc-900/30 backdrop-blur-xs z-40 lg:hidden" onClick={() => setSidebar(false)} />}

      <div className="flex-1 flex flex-col min-w-0 bg-white">
        {/* ═══ TOP NAVBAR ═══ */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-zinc-200/80">
          <div className="h-16 flex items-center justify-between px-4 lg:px-8 gap-3 sm:gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button onClick={() => setSidebar(true)} aria-label="Open menu" className="lg:hidden p-2 hover:bg-zinc-100 rounded-xl transition-all text-zinc-700">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" /></svg>
              </button>

              {/* Current section breadcrumb */}
              <div className="hidden md:flex items-center gap-2 shrink-0">
                <span className="text-xs font-semibold text-zinc-400">Raasta</span>
                <span className="text-zinc-300">/</span>
                <span className="text-sm font-bold text-zinc-900 flex items-center gap-1.5">
                  <span>{activeItem?.icon || '🏠'}</span>
                  <span>{activeItem?.label || t('dashboard')}</span>
                </span>
              </div>
            </div>

            {/* Search */}
            <div ref={searchRef} className="relative flex-1 max-w-md">
              <div className="relative">
                <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
                <input type="text" value={searchQuery} onChange={(e) => handleSearch(e.target.value)}
                  onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
                  placeholder={t('search')}
                  className="w-full pl-10 pr-4 py-2 bg-zinc-100/80 border border-zinc-200/90 rounded-xl text-sm text-zinc-900 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all placeholder:text-zinc-400" />
                {searching && <div className="absolute right-3 top-1/2 -translate-y-1/2"><div className="w-4 h-4 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" /></div>}
              </div>
              {searchOpen && searchResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-zinc-200 overflow-hidden z-50 max-h-80 overflow-y-auto">
                  <div className="p-2">
                    <p className="px-3 py-1.5 text-[10px] font-bold text-zinc-400 uppercase">{t('careers')}</p>
                    {searchResults.map((career) => (
                      <Link key={career._id} to={`/dashboard/careers/${career.slug}`}
                        onClick={() => { setSearchOpen(false); setSearchQuery(''); }}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-zinc-50 transition-all group">
                        <div className="w-9 h-9 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-xl flex items-center justify-center text-white text-sm font-bold shadow-xs">
                          {career.title?.[0] || '💼'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-zinc-900 truncate">{career.title}</p>
                          <p className="text-[11px] text-zinc-500 truncate">{career.category || 'Career'}</p>
                        </div>
                        <svg className="w-4 h-4 text-zinc-300 group-hover:text-emerald-600 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {searchOpen && searchQuery.length >= 2 && searchResults.length === 0 && !searching && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-zinc-200 p-6 text-center z-50">
                  <p className="text-sm font-medium text-zinc-500">{lang === 'hi' ? `"${searchQuery}" के लिए कोई परिणाम नहीं` : `No results found for "${searchQuery}"`}</p>
                </div>
              )}
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={toggleLanguage}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200/80 border border-zinc-200 transition-all text-xs font-bold text-zinc-700">
                <span>🌐</span>
                <span>{lang === 'hi' ? 'EN' : 'HI'}</span>
              </button>

              <Link to="/dashboard/profile" className="hidden sm:flex items-center gap-2.5 pl-2.5 pr-3 py-1 rounded-xl hover:bg-zinc-100 border border-transparent hover:border-zinc-200 transition-all">
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-lg object-cover" />
                ) : (
                  <div className={`w-8 h-8 bg-gradient-to-br ${config.gradient} rounded-lg flex items-center justify-center text-white font-bold text-xs`}>
                    {user?.name?.[0] || '?'}
                  </div>
                )}
                <div className="min-w-0 text-left">
                  <p className="text-xs font-bold text-zinc-900 truncate max-w-[110px] leading-tight">{user?.name}</p>
                  <p className="text-[10px] font-semibold text-zinc-500 capitalize leading-tight">{config.labelEn}</p>
                </div>
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 p-3.5 sm:p-5 lg:p-8 pb-24 lg:pb-8 overflow-auto bg-white">
          <Outlet />
        </main>
      </div>

      {/* ═══ MOBILE BOTTOM NAVIGATION BAR ═══ */}
      <nav className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white/95 backdrop-blur-lg border-t border-zinc-200 px-1 py-1.5 flex items-center justify-around shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        {bottomNav.map((item) => {
          const active = isActive(item);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex-1 flex flex-col items-center justify-center py-1 rounded-xl transition-all duration-200 active:scale-95 ${
                active ? 'text-emerald-700' : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <div className="relative">
                <span className={`text-xl block transition-transform duration-200 ${active ? 'scale-110' : ''}`}>
                  {item.icon}
                </span>
                {active && (
                  <span
                    className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full"
                    style={{ background: config.accentBg }}
                  />
                )}
              </div>
              <span className={`text-[10px] mt-0.5 tracking-tight truncate max-w-[64px] ${active ? 'font-bold text-emerald-700' : 'font-medium text-zinc-500'}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {showLogoutConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-zinc-900/40 backdrop-blur-xs p-4" onClick={() => setShowLogoutConfirm(false)}>
          <div className="bg-white border border-zinc-200 rounded-3xl p-8 max-w-sm w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="w-14 h-14 bg-red-50 border border-red-100 rounded-2xl flex items-center justify-center text-2xl mx-auto mb-5">🚪</div>
            <h3 className="text-xl font-extrabold text-zinc-900 text-center mb-2">{lang === 'hi' ? 'जाने के लिए तैयार?' : 'Ready to leave?'}</h3>
            <p className="text-sm text-zinc-500 text-center mb-8">{lang === 'hi' ? 'आप अपने डैशबोर्ड से लॉग आउट हो जाएंगे। क्या आप निश्चित हैं?' : "You'll be logged out of your dashboard. Are you sure?"}</p>
            <div className="flex gap-3">
              <button onClick={() => setShowLogoutConfirm(false)} className="flex-1 px-5 py-3 border border-zinc-200 rounded-2xl text-sm font-bold text-zinc-700 hover:bg-zinc-50 transition-all">{t('cancel')}</button>
              <button onClick={handleLogout} className="flex-1 px-5 py-3 bg-red-600 text-white rounded-2xl text-sm font-bold hover:bg-red-700 transition-all shadow-sm">{t('logout')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}