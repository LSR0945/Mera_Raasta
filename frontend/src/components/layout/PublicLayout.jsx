import { useState } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Logo from '../common/Logo';

export default function PublicLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white text-zinc-900">
      <nav className="bg-white/95 backdrop-blur-md border-b border-zinc-200/80 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Logo size="default" />

            <div className="hidden md:flex items-center gap-2">
              {user ? (
                <>
                  <Link
                    to="/dashboard"
                    className="px-4 py-2 text-sm font-semibold text-zinc-700 hover:text-zinc-900 rounded-xl hover:bg-zinc-100 transition-colors"
                  >
                    Dashboard
                  </Link>
                  <button
                    onClick={logout}
                    className="px-4 py-2 text-sm font-semibold text-zinc-500 hover:text-red-600 rounded-xl hover:bg-red-50 transition-colors"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="px-4 py-2 text-sm font-semibold text-zinc-700 hover:text-zinc-900 rounded-xl hover:bg-zinc-100 transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="px-4 py-2 text-sm font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 shadow-sm shadow-emerald-600/20 transition-all"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>

            <button
              onClick={() => setOpen(!open)}
              aria-label="Toggle menu"
              className="md:hidden p-2 rounded-xl text-zinc-700 hover:bg-zinc-100 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={open ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
              </svg>
            </button>
          </div>
        </div>

        {open && (
          <div className="md:hidden border-t border-zinc-200 bg-white px-4 py-3 space-y-2 shadow-lg">
            {user ? (
              <>
                <Link to="/dashboard" className="block px-3 py-2 rounded-xl text-sm font-semibold text-zinc-800 hover:bg-zinc-100" onClick={() => setOpen(false)}>Dashboard</Link>
                <button onClick={() => { logout(); setOpen(false); }} className="block w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="block px-3 py-2 rounded-xl text-sm font-semibold text-zinc-800 hover:bg-zinc-100" onClick={() => setOpen(false)}>Sign In</Link>
                <Link to="/register" className="block px-3 py-2 rounded-xl text-sm font-semibold text-white bg-emerald-600 text-center" onClick={() => setOpen(false)}>Get Started</Link>
              </>
            )}
          </div>
        )}
      </nav>
      <Outlet />
    </div>
  );
}