import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from '../components/ui';

export default function Landing() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="min-h-screen bg-pitch-950 text-white">
      <header className="absolute inset-x-0 top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
            <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-lime-500 text-pitch-950">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="8" /><path d="M7 16c2.5-1 4.5-3 5.5-5.5S14.5 6 16 5" /></svg>
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-pitch-950"></span>
            </div>
            <div>
              <div className="font-display text-3xl leading-none font-semibold tracking-wide">KRIKBUZZ <span className="text-lime-400">LIVE</span></div>
              <div className="mt-1 text-[10px] tracking-[0.2em] text-white/55 uppercase">The match centre, reimagined</div>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle className="!bg-white/5 !text-white !border-white/15 hover:!bg-white/10" />
            <Link to={isAuthenticated ? '/home' : '/login'} className="btn-secondary !py-2.5 hidden sm:inline-flex">{isAuthenticated ? 'Go to Dashboard' : 'Sign In'}</Link>
            {!isAuthenticated && <Link to="/signup" className="btn-primary !py-2.5">Get Started</Link>}
          </div>
        </div>
      </header>

      <section className="relative min-h-[92vh] overflow-hidden">
        <div className="absolute inset-0 bg-stadium bg-cover bg-center" />
        <div className="absolute inset-0 bg-gradient-to-r from-pitch-950/85 via-pitch-950/55 to-pitch-950/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-pitch-950 via-transparent to-pitch-950/30" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-5 pb-16 pt-32 sm:px-8 lg:grid-cols-[1.1fr_.9fr] lg:items-end lg:pt-40">
          <div className="max-w-3xl animate-fade-up">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-lime-500/30 bg-pitch-950/40 px-3 py-1.5 text-xs font-semibold tracking-[0.18em] text-lime-400 uppercase backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
              Live cricket. Real-time. AI-powered.
            </div>
            <h1 className="font-display text-6xl leading-[0.9] font-semibold tracking-wide sm:text-7xl lg:text-8xl">
              EVERY BALL.
              <span className="block text-lime-400">EVERY FAN.</span>
              <span className="block">EVERY MOMENT.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
              Krikbuzz Live brings the stadium to your screen. Follow ball-by-ball action, make smart predictions, chat with fans, and ask AI questions grounded in real match data.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to={isAuthenticated ? '/home' : '/signup'} className="btn-primary">
                {isAuthenticated ? 'Open Dashboard' : 'Get Started Free'}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
              </Link>
              <Link to={isAuthenticated ? '/match/demo' : '/login'} className="btn-secondary">
                {isAuthenticated ? 'Watch Demo Match' : 'Sign In'}
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-6 text-sm text-white/65">
              <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-lime-400" />Live WebSocket feed</div>
              <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-lime-400" />AI match insights</div>
              <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-lime-400" />Fan predictions & leaderboard</div>
            </div>
          </div>

          <div className="animate-fade-up [animation-delay:120ms]">
            <div className="rounded-2xl border border-white/10 bg-pitch-950/55 p-5 shadow-2xl backdrop-blur-md sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="chip bg-red-500/15 text-red-300 border border-red-400/20"><span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-red-400 animate-pulse inline-block" />LIVE</span>
                  <span className="chip bg-amber-400/15 text-amber-200 border border-amber-300/20">DEMO DATA</span>
                </div>
                <span className="text-xs text-white/50">T20  Krikbuzz Arena</span>
              </div>
              <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                <TeamBlock flag="https://flagcdn.com/w80/in.png" name="India" short="IND" />
                <div className="text-center"><div className="font-display text-2xl text-white/40">VS</div></div>
                <TeamBlock flag="https://flagcdn.com/w80/au.png" name="Australia" short="AUS" align="right" />
              </div>
              <div className="mt-6 rounded-xl bg-white/5 border border-white/10 p-4">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-white/45">Featured demo match</p>
                    <p className="mt-1 font-display text-4xl leading-none text-white">IND <span className="text-lime-400">LIVE</span></p>
                    <p className="mt-1 text-sm text-white/60">Ball-by-ball simulation every 3 seconds</p>
                  </div>
                  <Link to={isAuthenticated ? '/match/demo' : '/signup'} className="btn-primary !px-4 !py-2.5 text-xs sm:text-sm">Follow Live</Link>
                </div>
              </div>
              <p className="mt-4 text-[11px] leading-relaxed text-white/40">Simulated match data for demonstration. Scores are generated for the platform demo and are not real match results.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 bg-[#0a1d17] px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime-400">Built for real match moments</p>
            <h2 className="mt-3 font-display text-5xl leading-none font-semibold tracking-wide sm:text-6xl">More than a scoreboard.</h2>
            <p className="mt-4 text-white/65">A complete fan experience  live data, smart predictions, real-time chat, and AI that answers from actual match events.</p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            <FeatureCard title="Live Match Centre" desc="Ball-by-ball feed, scorecard, stats, and momentum  updated in real time over WebSockets." />
            <FeatureCard title="Fan Predictions" desc="Predict the next over before it starts. Earn points for exact and adjacent calls." />
            <FeatureCard title="Ask Match AI" desc="Ask questions like current score or run rate and get answers grounded in stored ball data." />
            <FeatureCard title="Fan Zone Chat" desc="React to every moment with other fans in a moderated, real-time match chat." />
          </div>
        </div>
      </section>

      <section className="bg-cream px-5 py-20 text-pitch-950 sm:px-8 dark:bg-[#0f1e31] dark:text-white">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-pitch-700 dark:text-lime-400">Ready for first ball?</p>
            <h2 className="mt-3 font-display text-5xl leading-none font-semibold tracking-wide sm:text-6xl">Feel every over like you're in the stands.</h2>
            <p className="mt-4 max-w-xl text-slate-600 dark:text-slate-300">Create your fan account, follow the live demo match, lock your predictions, and climb the leaderboard.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/signup" className="btn-primary">Create Fan Account</Link>
              <Link to="/login" className="btn-outline-dark">Sign in</Link>
            </div>
          </div>
          <div className="card overflow-hidden">
            <img src="https://images.unsplash.com/photo-1531415074968-036ba1b575da?q=80&w=1600&auto=format&fit=crop" alt="Cricket stadium under lights" className="h-[340px] w-full object-cover" loading="lazy" />
            <div className="flex items-center justify-between gap-4 p-5">
              <div>
                <p className="font-semibold text-pitch-950 dark:text-white">Live demo match running now</p>
                <p className="text-sm text-slate-600 dark:text-slate-300">A new delivery is generated every 3 seconds.</p>
              </div>
              <span className="chip bg-red-50 text-red-700 border border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-400/20">LIVE</span>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-pitch-950 px-5 py-10 text-white/60 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="font-display text-2xl text-white tracking-wide">KRIKBUZZ <span className="text-lime-400">LIVE</span></div>
            <p className="mt-1 text-sm">Every Ball. Every Fan. Every Moment.</p>
          </div>
          <p className="text-sm">Built for the AccioJob AI Open. Demo data is clearly labeled.</p>
        </div>
      </footer>
    </div>
  );
}

function TeamBlock({ flag, name, short, align = 'left' }) {
  return (
    <div className={align === 'right' ? 'text-right' : ''}>
      <div className={`flex items-center gap-3 ${align === 'right' ? 'justify-end' : ''}`}>
        {align !== 'right' && <img src={flag} alt={`${name} flag`} className="h-10 w-14 rounded object-cover border border-white/10" />}
        <div>
          <div className="font-display text-3xl leading-none text-white">{short}</div>
          <div className="text-xs text-white/55">{name}</div>
        </div>
        {align === 'right' && <img src={flag} alt={`${name} flag`} className="h-10 w-14 rounded object-cover border border-white/10" />}
      </div>
    </div>
  );
}

function FeatureCard({ title, desc }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-lime-500/15 text-lime-400">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="8"/><path d="M7 16c2.5-1 4.5-3 5.5-5.5S14.5 6 16 5"/></svg>
      </div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-white/60">{desc}</p>
    </div>
  );
}
