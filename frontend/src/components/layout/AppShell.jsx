import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { initials, cx } from '../../lib/format';
import { ThemeToggle } from '../ui';

const navItems = [
  { to: '/home', label: 'Home' },
  { to: '/matches', label: 'Live Matches' },
  { to: '/predictions', label: 'Predictions' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/fan-zone', label: 'Fan Zone' },
  { to: '/ask-ai', label: 'Ask Match AI' },
  { to: '/profile', label: 'Profile' },
  { to: '/settings', label: 'Settings' },
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <div className="min-h-screen bg-[#f4f7f5] text-ink dark:bg-[#0a1626] dark:text-slate-100">
      <div className="lg:hidden sticky top-0 z-40 flex items-center justify-between border-b border-pitch-900/10 bg-white/95 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-[#0f1e31]/95">
        <button onClick={() => setMobileOpen(v => !v)} className="rounded-md p-2 text-pitch-900 dark:text-white hover:bg-pitch-900/5 dark:hover:bg-white/10" aria-label="Open menu">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
        </button>
        <Link to="/home" className="flex items-center gap-2">
          <BrandMark small />
          <span className="font-display text-2xl font-semibold tracking-wide text-pitch-900 dark:text-white">KRIKBUZZ <span className="text-pitch-700 dark:text-lime-400">LIVE</span></span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle className="!px-2.5 !py-2" />
          <div className="h-9 w-9 rounded-full bg-pitch-900 text-lime-400 flex items-center justify-center text-xs font-bold">{initials(user?.name)}</div>
        </div>
      </div>

      <div className="flex">
        <aside className={cx("fixed inset-y-0 left-0 z-50 w-[280px] border-r border-white/10 bg-pitch-950 text-white transition-transform lg:static lg:translate-x-0", mobileOpen ? "translate-x-0" : "-translate-x-full")}>
          <div className="flex h-full flex-col">
            <div className="px-6 py-6 border-b border-white/10">
              <Link to="/home" className="flex items-center gap-3" onClick={() => setMobileOpen(false)}>
                <BrandMark />
                <div>
                  <div className="font-display text-3xl leading-none font-semibold tracking-wide">KRIKBUZZ <span className="text-lime-400">LIVE</span></div>
                  <div className="mt-1 text-[11px] tracking-[0.18em] text-white/55 uppercase">Every ball. Every moment.</div>
                </div>
              </Link>
            </div>
            <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/35">Match Centre</p>
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => cx("flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition", isActive ? "bg-lime-500 text-white shadow-glow" : "text-white/75 hover:bg-white/6 hover:text-white")}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
            <div className="border-t border-white/10 p-4">
              <div className="mb-3 rounded-xl bg-white/5 p-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-lime-500/15 border border-lime-500/30 flex items-center justify-center text-lime-400 font-bold text-sm">{initials(user?.name)}</div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-white">{user?.name}</div>
                    <div className="truncate text-xs text-white/50 capitalize">{user?.role}  {user?.points ?? 0} pts</div>
                  </div>
                </div>
              </div>
              <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/70 hover:bg-white/6 hover:text-white transition">
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </aside>
        {mobileOpen && <button aria-label="Close menu" className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMobileOpen(false)} />}

        <div className="min-w-0 flex-1">
          <header className="hidden lg:flex sticky top-0 z-30 items-center justify-between border-b border-pitch-900/10 bg-[#f4f7f5]/90 px-8 py-4 backdrop-blur dark:border-white/10 dark:bg-[#0a1626]/90">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-pitch-700 dark:text-lime-400">Krikbuzz Live Platform</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">Real-time cricket, powered by data and AI.</p>
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <div className="hidden xl:flex items-center gap-2 rounded-full border border-lime-600/20 bg-lime-500/10 px-3 py-1.5 text-xs font-medium text-pitch-900 dark:text-lime-300 dark:border-lime-400/20">
                <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>
                Demo match is live
              </div>
              <Link to="/match/demo" className="btn-primary !py-2.5">Open Match Centre</Link>
            </div>
          </header>
          <main className="px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

function BrandMark({ small = false }) {
  return (
    <div className={cx("relative flex items-center justify-center rounded-xl bg-lime-500 text-pitch-950", small ? "h-9 w-9" : "h-11 w-11")}>
      <svg viewBox="0 0 24 24" className={small ? "h-5 w-5" : "h-6 w-6"} fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="8" />
        <path d="M7 16c2.5-1 4.5-3 5.5-5.5S14.5 6 16 5" />
      </svg>
      <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-pitch-950"></span>
    </div>
  );
}
