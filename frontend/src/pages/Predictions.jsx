import React, { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../lib/api';
import { PageHeader, Card, Spinner, ErrorState, EmptyState, Badge } from '../components/ui';
import { bucketLabel } from '../lib/format';

const BUCKETS = ['0-5', '6-10', '11+'];

export default function Predictions() {
  const [match, setMatch] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState('');
  const [message, setMessage] = useState('');
  const [msgTone, setMsgTone] = useState('ok');
  const [aiPick, setAiPick] = useState(null);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [m, p] = await Promise.all([
        apiRequest('/api/matches/demo'),
        apiRequest('/api/matches/demo/predictions/me'),
      ]);
      setMatch(m);
      setPredictions(p.predictions || []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); const t = setInterval(load, 8000); return () => clearInterval(t); }, []);

  const nextOvers = useMemo(() => {
    if (!match) return [];
    const currentOver = match.currentOver ?? 0;
    const arr = [];
    for (let o = currentOver + 1; o < Math.min((match.oversLimit ?? 20), currentOver + 6); o++) arr.push(o);
    return arr;
  }, [match]);

  useEffect(() => {
    // Simple AI suggestion based on current run rate (fun/transparent)
    const rr = match?.score?.[match?.battingTeam]?.runRate ?? 6;
    const pick = rr >= 10 ? '11+' : rr >= 6 ? '6-10' : '0-5';
    const confidence = rr >= 10 ? 72 : rr >= 6 ? 64 : 58;
    setAiPick({ pick, confidence, reason: `Based on current run rate (${rr}). This is a fun suggestion, not a guarantee.` });
  }, [match]);

  const predict = async (over, bucket) => {
    setSubmitting(`${over}-${bucket}`);
    setMessage('');
    try {
      await apiRequest('/api/matches/demo/predictions', { method: 'POST', body: { innings: match.innings, over, bucket } });
      setMsgTone('ok');
      setMessage(`Prediction locked for over ${over + 1}: ${bucketLabel(bucket)}.`);
      await load();
    } catch (e) {
      setMsgTone('err');
      setMessage(e.message);
    } finally {
      setSubmitting('');
    }
  };

  if (loading) return <Spinner label="Loading predictions..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const batScore = match?.score?.[match?.battingTeam] || { runs: 0, wickets: 0, overs: '0.0', runRate: 0 };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Fan predictions"
        title="Predict the Next Over"
        description="Lock your call before the over starts. Feel the thrill, earn points, and climb the leaderboard."
        action={<Badge tone="demo">DEMO MATCH</Badge>}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl p-5 bg-gradient-to-br from-lime-500/20 to-transparent border border-lime-400/20">
          <p className="text-xs uppercase tracking-[0.18em] text-lime-300">Live score</p>
          <p className="mt-2 font-display text-4xl text-white">{match?.battingTeam} {batScore.runs}/{batScore.wickets}</p>
          <p className="text-sm text-white/60 mt-1">{batScore.overs} overs ? RR {batScore.runRate}</p>
        </div>
        <div className="rounded-2xl p-5 bg-[#12243a] border border-white/10">
          <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Your points</p>
          <p className="mt-2 font-display text-4xl text-white">{predictions.filter(p=>p.status==='scored').reduce((s,p)=>s+(p.pointsAwarded||0),0)}</p>
          <p className="text-sm text-white/60 mt-1">From scored predictions in this match</p>
        </div>
        <div className="rounded-2xl p-5 bg-[#12243a] border border-white/10">
          <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Rule</p>
          <p className="mt-2 font-display text-4xl text-lime-400">10 / 3</p>
          <p className="text-sm text-white/60 mt-1">Exact bucket / near bucket</p>
        </div>
      </div>

      {message && <div className={`rounded-xl px-4 py-3 text-sm ${msgTone === 'ok' ? 'bg-emerald-500/10 text-emerald-200 border border-emerald-400/20' : 'bg-red-500/10 text-red-200 border border-red-400/20'}`}>{message}</div>}

      <div className="grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-xl font-semibold text-pitch-950 dark:text-white">Make your call</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">Innings {match?.innings} ? Current over {match?.currentOver}.{match?.currentBallInOver}</p>
            </div>
          </div>

          {aiPick && (
            <div className="mb-5 rounded-2xl border border-lime-400/20 bg-lime-500/10 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-lime-300">?? AI suggestion (optional)</p>
                  <p className="mt-1 text-white font-medium">Predicted bucket: <span className="text-lime-300">{bucketLabel(aiPick.pick)}</span></p>
                  <p className="text-xs text-white/55 mt-1">{aiPick.reason}</p>
                </div>
                <div className="text-right">
                  <p className="font-display text-3xl text-lime-400">{aiPick.confidence}%</p>
                  <p className="text-xs text-white/50">confidence</p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {nextOvers.length === 0 ? <EmptyState title="No future overs available" description="The innings may be near completion. Predictions will open when a new innings starts." /> : nextOvers.map((over) => {
              const existing = predictions.find(p => p.innings === match.innings && p.over === over);
              return (
                <div key={over} className="rounded-2xl bg-white/5 border border-white/10 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-display text-2xl text-pitch-950 dark:text-white">Over {over + 1}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">How many runs will be scored?</p>
                    </div>
                    {existing ? (
                      <Badge tone={existing.status === 'scored' ? 'lime' : 'upcoming'}>{existing.status === 'scored' ? `Scored: ${existing.pointsAwarded} pts` : 'Locked'}</Badge>
                    ) : (
                      <span className="text-xs text-lime-300">Open for prediction</span>
                    )}
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {BUCKETS.map((b) => {
                      const selected = existing?.bucket === b;
                      const isAi = aiPick?.pick === b && !existing;
                      return (
                        <button key={b} disabled={!!existing || submitting !== ''} onClick={() => predict(over, b)}
                          className={`relative rounded-xl px-4 py-4 text-sm font-semibold transition border ${selected ? 'border-lime-500 bg-lime-500 text-pitch-950' : 'border-white/10 bg-[#0f1e31] text-white hover:border-lime-400/40 hover:bg-lime-500/10'} disabled:cursor-not-allowed disabled:opacity-60`}>
                          {isAi && <span className="absolute -top-2 left-3 text-[10px] px-2 py-0.5 rounded-full bg-lime-500 text-pitch-950 font-bold">AI PICK</span>}
                          <div className="text-lg">{bucketLabel(b)}</div>
                          <div className={`text-xs mt-1 ${selected ? 'text-pitch-900/70' : 'text-white/45'}`}>runs</div>
                          {submitting === `${over}-${b}` && <span className="ml-2 text-xs">...</span>}
                        </button>
                      );
                    })}
                  </div>
                  {existing && existing.status === 'scored' && <p className="mt-3 text-xs text-slate-400">Actual runs: {existing.actualRuns} ({bucketLabel(existing.actualBucket)})</p>}
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="text-xl font-semibold text-pitch-950 dark:text-white">Your predictions</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">History for this match.</p>
          <div className="mt-4 space-y-3">
            {predictions.length === 0 ? (
              <div className="rounded-2xl bg-white/5 border border-white/10 p-6 text-center">
                <div className="text-3xl mb-2">??</div>
                <p className="text-white font-medium">No predictions yet</p>
                <p className="text-sm text-white/50 mt-1">Pick a bucket for the next over to start playing.</p>
              </div>
            ) : predictions.slice().reverse().map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/5 border border-white/10 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-pitch-950 dark:text-white">Innings {p.innings}, Over {p.over + 1}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{bucketLabel(p.bucket)} {p.actualRuns !== null && p.actualRuns !== undefined ? ` ? Actual: ${p.actualRuns}` : ''}</p>
                </div>
                <div className="text-right">
                  <Badge tone={p.status === 'scored' ? (p.pointsAwarded > 0 ? 'lime' : 'default') : 'upcoming'}>{p.status}</Badge>
                  <div className="mt-1 text-xs font-semibold text-lime-300">{p.pointsAwarded} pts</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
