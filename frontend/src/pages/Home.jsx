import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { PageHeader, Card, Stat, Badge, Spinner, EmptyState, ErrorState } from '../components/ui';
import { MatchCard } from '../components/MatchCard';

export default function Home() {
  const { user } = useAuth();
  const [matches, setMatches] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [m, lb] = await Promise.all([
        apiRequest('/api/matches'),
        apiRequest('/api/matches/demo/leaderboard').catch(() => []),
      ]);
      setMatches(m);
      setLeaderboard(lb || []);
    } catch (e) {
      setError(e.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const live = matches.find(m => m.matchId === 'demo') || matches.find(m => m.status === 'live');
  const upcoming = matches.filter(m => m.status === 'upcoming').slice(0, 2);
  const recent = matches.filter(m => m.status === 'completed').slice(0, 2);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Fan dashboard"
        title={`Welcome, ${user?.name?.split(' ')[0] || 'Fan'}`}
        description="Follow the live demo match, lock your over predictions, and keep up with every key moment."
        action={<Link to="/match/demo" className="btn-primary">Go to Live Match</Link>}
      />

      {loading ? <Spinner label="Loading dashboard..." /> : error ? <ErrorState message={error} onRetry={load} /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Your points" value={user?.points ?? 0} sub="Earned from predictions" />
            <Stat label="Live matches" value={matches.filter(m => m.status === 'live').length} sub="Demo match runs continuously" />
            <Stat label="Leaderboard rank" value={leaderboard.findIndex(e => e.name === user?.name) >= 0 ? `#${leaderboard.findIndex(e => e.name === user?.name) + 1}` : ''} sub="On demo match leaderboard" />
            <Stat label="Prediction rule" value="10 / 3" sub="Exact / adjacent bucket points" />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.5fr_.9fr]">
            <div className="space-y-6">
              <section>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold text-pitch-950">Featured live match</h2>
                    <p className="text-sm text-slate-600">Real-time demo feed with a new delivery every 3 seconds.</p>
                  </div>
                  <Badge tone="demo">DEMO DATA</Badge>
                </div>
                {live ? <MatchCard match={live} /> : <EmptyState title="No live match" description="The demo match will appear here once the backend is running." />}
              </section>

              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-pitch-950">Upcoming matches</h2>
                  <Link to="/matches" className="text-sm font-semibold text-pitch-800 hover:underline">View all</Link>
                </div>
                {upcoming.length ? <div className="grid gap-4 md:grid-cols-2">{upcoming.map(m => <MatchCard key={m.matchId} match={m} />)}</div>
                  : <EmptyState title="No upcoming fixtures" description="Sample fixtures will appear here." />}
              </section>

              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-pitch-950">Recent results</h2>
                  <Link to="/matches" className="text-sm font-semibold text-pitch-800 hover:underline">View all</Link>
                </div>
                {recent.length ? <div className="grid gap-4 md:grid-cols-2">{recent.map(m => <MatchCard key={m.matchId} match={m} />)}</div>
                  : <EmptyState title="No recent results" description="Completed matches will show up here." />}
              </section>
            </div>

            <div className="space-y-6">
              <Card className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold text-pitch-950">Quick actions</h2>
                </div>
                <div className="mt-4 grid gap-3">
                  <QuickLink to="/predictions" title="Make a prediction" desc="Pick the next over's run bucket before it starts." />
                  <QuickLink to="/leaderboard" title="Leaderboard" desc="See who's reading the game best." />
                  <QuickLink to="/ask-ai" title="Ask Match AI" desc="Get answers grounded in stored match data." />
                  <QuickLink to="/fan-zone" title="Fan Zone" desc="Chat live with other fans during the match." />
                </div>
              </Card>

              <Card className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold text-pitch-950">Top predictors</h2>
                  <Link to="/leaderboard" className="text-sm font-semibold text-pitch-800 hover:underline">Full table</Link>
                </div>
                <div className="mt-4 space-y-3">
                  {leaderboard.length === 0 ? (
                    <p className="text-sm text-slate-500">No predictions yet. Be the first to predict an over.</p>
                  ) : leaderboard.slice(0, 5).map((e) => (
                    <div key={e.userId} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-pitch-900 text-xs font-bold text-lime-400">{e.rank}</span>
                        <div>
                          <p className="text-sm font-medium text-pitch-950">{e.name}</p>
                          <p className="text-xs text-slate-500">{e.accuracy}% accuracy</p>
                        </div>
                      </div>
                      <span className="font-semibold text-pitch-900">{e.points} pts</span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="overflow-hidden">
                <img src="https://images.unsplash.com/photo-1531415074968-036ba1b575da?q=80&w=1200&auto=format&fit=crop" alt="Cricket ball on pitch" className="h-40 w-full object-cover" loading="lazy" />
                <div className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pitch-700">Match note</p>
                  <p className="mt-2 text-sm text-slate-600">This platform uses a simulated demo match when no live feed is connected. All demo scores are labeled and generated from stored delivery events.</p>
                </div>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function QuickLink({ to, title, desc }) {
  return (
    <Link to={to} className="group rounded-xl border border-pitch-900/10 bg-white px-4 py-3 transition hover:border-lime-500/40 hover:bg-slate-50 dark:hover:bg-white/5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-pitch-950">{title}</p>
          <p className="text-xs text-slate-500">{desc}</p>
        </div>
        <span className="text-pitch-700 transition group-hover:translate-x-0.5">?</span>
      </div>
    </Link>
  );
}
