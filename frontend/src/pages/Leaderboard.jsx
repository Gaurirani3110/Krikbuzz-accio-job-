import React, { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { PageHeader, Card, Spinner, ErrorState, EmptyState, Badge } from '../components/ui';
import { useAuth } from '../context/AuthContext';

export default function Leaderboard() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const data = await apiRequest('/api/matches/demo/leaderboard');
      setRows(data);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, []);

  const top3 = rows.slice(0, 3);
  const rest = rows.slice(3);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Fan rankings"
        title="Leaderboard"
        description="Predict overs, earn points, climb the table. Exact = 10 pts, near miss = 3 pts."
        action={<button onClick={load} className="btn-outline-dark">Refresh</button>}
      />

      {loading ? <Spinner label="Loading leaderboard..." /> : error ? <ErrorState message={error} onRetry={load} /> : rows.length === 0 ? (
        <EmptyState title="No leaderboard entries yet" description="Make a prediction on the Predictions page to appear here." />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            {[1,0,2].map((idx) => {
              const r = top3[idx];
              if (!r) return <div key={idx} className="hidden md:block" />;
              const isFirst = r.rank === 1;
              return (
                <div key={r.userId} className={`relative overflow-hidden rounded-3xl border p-6 ${isFirst ? 'bg-gradient-to-b from-lime-500/20 to-[#12243a] border-lime-400/30 md:-mt-2' : 'bg-[#12243a] border-white/10'}`}>
                  <div className="absolute top-0 right-0 p-4 font-display text-6xl text-white/5">#{r.rank}</div>
                  <div className="flex items-center gap-4">
                    <div className={`h-14 w-14 rounded-2xl flex items-center justify-center text-lg font-bold ${isFirst ? 'bg-lime-500 text-white' : 'bg-white/10 text-white'}`}>
                      {r.name?.slice(0,2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.18em] text-white/40">{isFirst ? 'Top predictor' : `Rank #${r.rank}`}</p>
                      <p className="text-xl font-semibold text-white mt-1">{r.name}</p>
                    </div>
                  </div>
                  <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-xl bg-black/20 p-3"><p className="font-display text-2xl text-lime-400">{r.points}</p><p className="text-[11px] text-white/45">Points</p></div>
                    <div className="rounded-xl bg-black/20 p-3"><p className="font-display text-2xl text-white">{r.exact}</p><p className="text-[11px] text-white/45">Exact</p></div>
                    <div className="rounded-xl bg-black/20 p-3"><p className="font-display text-2xl text-white">{r.accuracy}%</p><p className="text-[11px] text-white/45">Accuracy</p></div>
                  </div>
                </div>
              );
            })}
          </div>

          <Card className="overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-pitch-950 dark:text-white">All rankings</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Demo match leaderboard</p>
              </div>
              <Badge tone="demo">DEMO DATA</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-left text-xs uppercase tracking-[0.14em] text-slate-400">
                    <th className="py-3 px-5 font-semibold">Rank</th>
                    <th className="py-3 px-4 font-semibold">Fan</th>
                    <th className="py-3 px-4 font-semibold">Points</th>
                    <th className="py-3 px-4 font-semibold">Predictions</th>
                    <th className="py-3 px-4 font-semibold">Exact</th>
                    <th className="py-3 px-4 font-semibold">Adjacent</th>
                    <th className="py-3 px-4 font-semibold">Accuracy</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const mine = user && (r.userId === user.id || r.name === user.name);
                    return (
                      <tr key={r.userId} className={`border-b border-white/5 last:border-0 ${mine ? 'bg-lime-500/10' : 'hover:bg-white/[0.02]'}`}>
                        <td className="py-4 px-5">
                          <span className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${r.rank === 1 ? 'bg-lime-500 text-white' : r.rank <= 3 ? 'bg-white/15 text-white' : 'bg-white/5 text-slate-300'}`}>{r.rank}</span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-full bg-pitch-900/40 border border-white/10 flex items-center justify-center text-xs font-bold text-lime-400">{r.name?.slice(0,2).toUpperCase()}</div>
                            <div className="font-medium text-pitch-950 dark:text-white">{r.name} {mine && <span className="ml-2 text-xs text-lime-400">(you)</span>}</div>
                          </div>
                        </td>
                        <td className="py-4 px-4 font-display text-xl text-pitch-950 dark:text-lime-400">{r.points}</td>
                        <td className="py-4 px-4 text-slate-600 dark:text-slate-300">{r.predictions}</td>
                        <td className="py-4 px-4 text-slate-600 dark:text-slate-300">{r.exact}</td>
                        <td className="py-4 px-4 text-slate-600 dark:text-slate-300">{r.adjacent}</td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-24 h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-lime-500 rounded-full" style={{width:`${Math.min(100,r.accuracy||0)}%`}} /></div>
                            <span className="text-slate-600 dark:text-slate-300">{r.accuracy}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
