import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useLiveMatch } from '../hooks/useLiveMatch';
import { apiRequest } from '../lib/api';
import { PageHeader, Badge, Spinner, ErrorState, EmptyState, Card } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const TABS = ['Overview', 'Scorecard', 'Ball-by-Ball', 'Statistics', 'AI Commentary'];

export default function MatchCentre() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const { match, balls, loading, error, wsStatus, reload } = useLiveMatch(id);
  const [tab, setTab] = useState('Overview');
  const [scorecard, setScorecard] = useState(null);
  const [scLoading, setScLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [milestone, setMilestone] = useState(null);
  const seenMilestonesRef = useRef(new Set());

  useEffect(() => {
    let mounted = true;
    async function loadScorecard() {
      setScLoading(true);
      try {
        const data = await apiRequest(`/api/matches/${id}/scorecard`);
        if (mounted) setScorecard(data);
      } catch {
        // ignore
      } finally {
        if (mounted) setScLoading(false);
      }
    }
    loadScorecard();
    const t = setInterval(loadScorecard, 8000);
    return () => { mounted = false; clearInterval(t); };
  }, [id, balls.length]);

  // Milestone popups (50/100/wicket/innings) based on stored ball events
  useEffect(() => {
    const prefs = (() => { try { return JSON.parse(localStorage.getItem('kb_prefs') || '{}'); } catch { return {}; } })();
    if (prefs.milestonePopups === false) return;
    if (!balls.length) return;
    const latest = [...balls].reverse().find(b => b.milestone && !seenMilestonesRef.current.has(`${b.seq}-${b.milestone.type}`));
    if (latest) {
      const key = `${latest.seq}-${latest.milestone.type}`;
      seenMilestonesRef.current.add(key);
      setMilestone({ ...latest.milestone, seq: latest.seq, over: `${latest.over}.${latest.ball}` });
      const t = setTimeout(() => setMilestone(null), 4200);
      return () => clearTimeout(t);
    }
  }, [balls]);

  const lastBall = balls.length ? balls[balls.length - 1] : null;
  const recentBalls = [...balls].reverse().slice(0, 30);

  // Build batter cards from scorecard (current innings) so "who is batting" is obvious
  const currentInnings = useMemo(() => {
    const inns = scorecard?.innings || [];
    return inns.find(i => i.innings === (match?.innings || 1)) || inns[inns.length - 1] || null;
  }, [scorecard, match]);

  const strikerName = lastBall?.striker;
  const nonStrikerName = lastBall?.nonStriker;
  const batterCards = useMemo(() => {
    const list = currentInnings?.batters || [];
    const byName = new Map(list.map(b => [b.name, b]));
    const cards = [];
    if (strikerName) cards.push({ role: 'Striker', ...(byName.get(strikerName) || { name: strikerName, runs: 0, balls: 0, fours: 0, sixes: 0, strikeRate: 0, dismissal: 'not out' }) });
    if (nonStrikerName) cards.push({ role: 'Non-striker', ...(byName.get(nonStrikerName) || { name: nonStrikerName, runs: 0, balls: 0, fours: 0, sixes: 0, strikeRate: 0, dismissal: 'not out' }) });
    return cards;
  }, [currentInnings, strikerName, nonStrikerName]);

  const simulate = async () => {
    setNotice('');
    try {
      await apiRequest(`/api/matches/${id}/simulate`, { method: 'POST' });
      setNotice('Manual ball simulated.');
    } catch (e) { setNotice(e.message); }
  };

  if (loading) return <Spinner label="Loading match centre..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!match) return <EmptyState title="Match not found" description="This match could not be loaded." />;

  const battingTeam = match.battingTeam;
  const batScore = match.score?.[battingTeam] || { runs: 0, wickets: 0, overs: '0.0', runRate: 0 };

  return (
    <div className="space-y-6">
      {milestone && <MilestonePopup milestone={milestone} onClose={() => setMilestone(null)} />}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Link to="/matches" className="text-sm text-slate-500 dark:text-slate-400 hover:text-pitch-800 dark:hover:text-lime-300">? Matches</Link>
            <span className="text-slate-300 dark:text-slate-600">/</span>
            <span className="text-sm text-slate-600 dark:text-slate-300">Match Centre</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {match.status === 'live' ? <Badge tone="live"><span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />LIVE</Badge> : <Badge tone={match.status === 'upcoming' ? 'upcoming' : 'done'}>{match.status.toUpperCase()}</Badge>}
            {match.isDemo && <Badge tone="demo">DEMO DATA</Badge>}
            <Badge tone="lime">{match.format}</Badge>
            <span className="text-xs text-slate-500 dark:text-slate-400">{match.series}</span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl leading-none font-semibold tracking-wide text-pitch-950 dark:text-white">
            {match.teamA.shortName} <span className="text-slate-400">vs</span> {match.teamB.shortName}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{match.venue} {match.isDemo ? '� Simulated feed (not real match scores)' : ''}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-pitch-900/10 bg-white px-4 py-3 dark:border-white/10 dark:bg-[#12243a]">
            <div className="text-xs uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Connection</div>
            <div className="mt-1 flex items-center gap-2 text-sm font-medium text-pitch-950 dark:text-white">
              <span className={`h-2 w-2 rounded-full ${wsStatus === 'live' ? 'bg-emerald-500' : wsStatus === 'reconnecting' ? 'bg-amber-500 animate-pulse' : 'bg-slate-400'}`} />
              {wsStatus === 'live' ? 'Live updates connected' : wsStatus === 'reconnecting' ? 'Reconnecting...' : 'Connecting...'}
            </div>
          </div>
          {isAdmin && <button onClick={simulate} className="btn-outline-dark">Simulate next ball</button>}
        </div>
      </div>
      {notice && <div className="rounded-lg bg-pitch-900/5 border border-pitch-900/10 px-4 py-3 text-sm text-pitch-900 dark:bg-white/5 dark:border-white/10 dark:text-slate-200">{notice}</div>}

            <div className="overflow-hidden rounded-3xl border border-lime-400/15 shadow-2xl">
        <div className="tv-score text-white p-5 sm:p-7 relative">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lime-400/60 to-transparent" />
          <div className="flex items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-2 rounded-full bg-red-500/15 border border-red-400/20 px-3 py-1 text-xs font-semibold text-red-200"><span className="h-2 w-2 rounded-full bg-red-400 animate-pulse"></span>LIVE</span>
              <span className="inline-flex items-center rounded-full bg-amber-400/15 border border-amber-300/20 px-3 py-1 text-xs font-semibold text-amber-200">DEMO DATA</span>
              <span className="text-xs text-white/45">{match.series}</span>
            </div>
            <div className="text-xs text-white/50">{match.venue}</div>
          </div>
          <div className="grid gap-6 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
            <TeamScore team={match.teamA} score={match.score?.[match.teamA.shortName]} active={match.battingTeam === match.teamA.shortName} />
            <div className="text-center">
              <div className="font-display text-4xl text-white/20">VS</div>
              <div className="mt-2 text-xs uppercase tracking-[0.18em] text-white/45">{match.status === 'live' ? `Innings ${match.innings}` : match.result || '-'}</div>
            </div>
            <TeamScore team={match.teamB} score={match.score?.[match.teamB.shortName]} active={match.battingTeam === match.teamB.shortName} align="right" />
          </div>
        </div>
        <div className="grid gap-px bg-white/10 sm:grid-cols-4">
          <SummaryCell label="Current score" value={`${battingTeam} ${batScore.runs}/${batScore.wickets}`} />
          <SummaryCell label="Overs" value={`${batScore.overs || '0.0'} / ${match.oversLimit}`} />
          <SummaryCell label="Run rate" value={`${batScore.runRate ?? 0}`} />
          <SummaryCell label="Target / Status" value={match.target ? `Target ${match.target}` : (match.result || 'In progress')} />
        </div>
      </div>

      {/* Last ball highlight */}
      {lastBall && (
        <Card className="p-4 sm:p-5 border-lime-500/30 bg-gradient-to-r from-lime-500/10 via-transparent to-transparent dark:from-lime-500/10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className={`h-14 w-14 rounded-2xl flex items-center justify-center font-display text-3xl shadow-sm ${lastBall.isWicket ? 'bg-red-600 text-white' : lastBall.runsOffBat >= 4 ? 'bg-lime-500 text-white' : 'bg-pitch-900 text-lime-400'}`}>
                {lastBall.isWicket ? 'W' : lastBall.totalRuns}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pitch-700 dark:text-lime-400">Last ball ? Over {lastBall.over}.{lastBall.ball}</p>
                <p className="mt-1 text-base sm:text-lg font-semibold text-pitch-950 dark:text-white">{lastBall.commentary}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{lastBall.bowler} to {lastBall.striker} ? {lastBall.battingTeam} {lastBall.scoreAfter?.runs}/{lastBall.scoreAfter?.wickets}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-600 dark:text-red-300 border border-red-500/20">
                <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>LIVE FEED
              </span>
            </div>
          </div>
        </Card>
      )}

      {/* This over */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-pitch-950 dark:text-white">This over</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Ball-by-ball sequence for the current over (live).</p>
          </div>
          <div className="text-sm text-slate-500 dark:text-slate-400">Over <span className="font-semibold text-pitch-950 dark:text-white">{(lastBall?.over ?? 0) + 1}</span> ? Bowler <span className="font-semibold text-pitch-950 dark:text-white">{lastBall?.bowler || '-'}</span></div>
        </div>
        <ThisOverStrip balls={balls} />
      </Card>

      {/* Live players spotlight */}
      <div className="grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-pitch-950 dark:text-white">At the crease</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">Who is batting right now (from live match state).</p>
            </div>
            <Badge tone="live">LIVE</Badge>
          </div>
          {batterCards.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {batterCards.map((b) => <BatterSpotlight key={b.role} batter={b} />)}
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">Waiting for first ball...</p>
          )}
        </Card>
        <Card className="p-5">
          <h2 className="text-lg font-semibold text-pitch-950 dark:text-white">Current bowler</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Bowling this over</p>
          <div className="mt-4 flex items-center gap-4 rounded-xl bg-slate-50 dark:bg-white/5 border border-pitch-900/10 dark:border-white/10 p-4">
            <div className="h-12 w-12 rounded-full bg-pitch-900 text-lime-400 flex items-center justify-center font-display text-xl">{(lastBall?.bowler || 'B').slice(0,1)}</div>
            <div>
              <p className="text-lg font-semibold text-pitch-950 dark:text-white">{lastBall?.bowler || '�'}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">vs {lastBall?.striker || '�'}</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <MiniInfo label="This over" value={lastBall ? `${lastBall.over + 1}` : '�'} />
            <MiniInfo label="Ball" value={lastBall ? `${lastBall.over}.${lastBall.ball}` : '�'} />
          </div>
        </Card>
      </div>

      <div className="border-b border-pitch-900/10 dark:border-white/10">
        <div className="flex gap-1 overflow-x-auto">
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`whitespace-nowrap px-4 py-3 text-sm font-semibold border-b-2 transition ${tab === t ? 'border-lime-500 text-pitch-950 dark:text-white bg-slate-50 dark:bg-white/5' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-pitch-900 dark:hover:text-white hover:bg-slate-50/70 dark:hover:bg-white/5'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'Overview' && <OverviewTab match={match} balls={recentBalls} />}
      {tab === 'Scorecard' && <ScorecardTab scorecard={scorecard} loading={scLoading} />}
      {tab === 'Ball-by-Ball' && <BallFeedTab balls={recentBalls} />}
      {tab === 'Statistics' && <StatsTab match={match} scorecard={scorecard} balls={balls} />}
      {tab === 'AI Commentary' && <AICommentaryTab balls={recentBalls} />}
    </div>
  );
}

function BatterSpotlight({ batter }) {
  const isStriker = batter.role === 'Striker';
  return (
    <div className={`rounded-xl border p-4 ${isStriker ? 'border-lime-500/40 bg-lime-500/5 dark:bg-lime-500/10 animate-pulse-glow' : 'border-pitch-900/10 bg-slate-50 dark:border-white/10 dark:bg-white/5'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`h-11 w-11 rounded-full flex items-center justify-center font-bold ${isStriker ? 'bg-lime-500 text-white' : 'bg-pitch-900 text-lime-400'}`}>
            {batter.name?.split(' ').map(p=>p[0]).slice(0,2).join('')}
          </div>
          <div>
            <p className="font-semibold text-pitch-950 dark:text-white">{batter.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{batter.role} {isStriker && <span className="text-lime-600 dark:text-lime-400">� on strike</span>}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-display text-3xl leading-none text-pitch-950 dark:text-white">{batter.runs ?? 0}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">({batter.balls ?? 0} balls)</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-md bg-white/70 dark:bg-black/10 py-2"><div className="font-semibold text-pitch-950 dark:text-white">{batter.fours ?? 0}</div><div className="text-slate-500 dark:text-slate-400">4s</div></div>
        <div className="rounded-md bg-white/70 dark:bg-black/10 py-2"><div className="font-semibold text-pitch-950 dark:text-white">{batter.sixes ?? 0}</div><div className="text-slate-500 dark:text-slate-400">6s</div></div>
        <div className="rounded-md bg-white/70 dark:bg-black/10 py-2"><div className="font-semibold text-pitch-950 dark:text-white">{batter.strikeRate ?? 0}</div><div className="text-slate-500 dark:text-slate-400">SR</div></div>
      </div>
    </div>
  );
}

function MilestonePopup({ milestone, onClose }) {
  const isBig = milestone.type === 'hundred';
  const isFifty = milestone.type === 'fifty';
  const isWicket = milestone.type === 'wicket';
  const headline = isBig ? 'CENTURY!' : isFifty ? 'FIFTY!' : isWicket ? 'WICKET!' : (milestone.title || 'MILESTONE!');
  const sub = isBig ? '100 runs celebration' : isFifty ? 'Half-century moment' : isWicket ? 'Breakthrough moment' : 'Match moment';
  const confetti = !isWicket;
  const pieces = Array.from({ length: 18 });
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 px-4" role="dialog" aria-live="polite" onClick={onClose}>
      <div className="animate-pop relative w-full max-w-md overflow-hidden rounded-3xl border border-lime-400/30 bg-pitch-950 text-white shadow-2xl" onClick={(e)=>e.stopPropagation()}>
        <div className="absolute inset-0 opacity-30" style={{background: 'radial-gradient(circle at top, #ff5a5f, transparent 55%)'}} />
        {confetti && <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {pieces.map((_,i) => (
            <span key={i} className="confetti-piece" style={{ left: `${(i*100)/18}%`, background: ['#ff5a5f','#ffffff','#7dd3fc','#fbbf24','#f87171'][i%5], animationDelay: `${(i%7)*0.08}s` }} />
          ))}
        </div>}
        <div className="relative p-7 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-lime-400">Match Milestone ? {sub}</p>
          <div className="mt-3 font-display text-7xl leading-none tracking-wide text-white drop-shadow">{headline}</div>
          <p className="mt-4 text-lg font-semibold text-white">{milestone.player || 'Match update'}</p>
          <p className="mt-2 text-sm text-white/70">{milestone.message}</p>
          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-white/50">
            <span className="chip bg-white/10 text-white/80 border border-white/10">Over {milestone.over}</span>
            <span className="chip bg-lime-500/15 text-lime-300 border border-lime-400/20">{milestone.type}</span>
          </div>
          <button onClick={onClose} className="mt-6 btn-primary !py-2.5">Continue watching</button>
        </div>
      </div>
    </div>
  );
}

function TeamScore({ team, score, active, align = 'left' }) {
  const hasScore = score && (score.overs !== '0.0' || score.runs > 0 || score.wickets > 0 || active);
  return (
    <div className={align === 'right' ? 'lg:text-right' : ''}>
      <div className={`flex items-center gap-4 ${align === 'right' ? 'lg:justify-end' : ''}`}>
        {align !== 'right' && <img src={team.logo} alt={team.name} className="h-12 w-16 rounded object-cover border border-white/10" />}
        <div>
          <div className="flex items-center gap-2">
            <span className="font-display text-4xl leading-none text-white">{team.shortName}</span>
            {active && <span className="chip bg-lime-500/20 text-lime-300 border border-lime-400/20">Batting</span>}
          </div>
          <p className="text-sm text-white/55">{team.name}</p>
        </div>
        {align === 'right' && <img src={team.logo} alt={team.name} className="h-12 w-16 rounded object-cover border border-white/10" />}
      </div>
      <div className={`mt-3 ${align === 'right' ? 'lg:text-right' : ''}`}>
        {hasScore ? (
          <div className="font-display text-5xl leading-none text-white">{score?.runs ?? 0}/{score?.wickets ?? 0} <span className="text-2xl text-white/50">({score?.overs ?? '0.0'})</span></div>
        ) : (
          <div className="text-white/40 text-sm">Yet to bat</div>
        )}
      </div>
    </div>
  );
}

function SummaryCell({ label, value }) {
  return (
    <div className="bg-white px-5 py-4 dark:bg-[#12243a]">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 text-lg font-semibold text-pitch-950 dark:text-white">{value}</p>
    </div>
  );
}

function MiniInfo({ label, value }) {
  return (
    <div className="rounded-lg border border-pitch-900/10 dark:border-white/10 p-3 bg-slate-50 dark:bg-white/5">
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 font-semibold text-pitch-950 dark:text-white">{value}</p>
    </div>
  );
}

function OverviewTab({ match, balls }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_.8fr]">
      <Card className="p-5">
        <h2 className="text-lg font-semibold text-pitch-950 dark:text-white">Latest deliveries</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Most recent ball events from the live feed.</p>
        <div className="mt-4 space-y-3">
          {balls.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">Waiting for the first delivery...</p> : balls.slice(0, 8).map((b) => (
            <div key={b.seq} className="flex gap-3 rounded-xl border border-pitch-900/8 bg-slate-50/70 p-3 dark:border-white/10 dark:bg-white/5">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg font-display text-lg ${b.isWicket ? 'bg-red-600 text-white' : b.runsOffBat >= 4 ? 'bg-lime-500 text-white' : 'bg-pitch-900 text-lime-400'}`}>
                {b.isWicket ? 'W' : b.totalRuns}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-pitch-800 dark:text-lime-300">Over {b.over}.{b.ball}</span>
                  <span className="text-xs text-slate-400">#{b.seq}</span>
                  {b.isWicket && <Badge tone="live">WICKET</Badge>}
                  {b.runsOffBat === 4 && <Badge tone="lime">FOUR</Badge>}
                  {b.runsOffBat === 6 && <Badge tone="lime">SIX</Badge>}
                </div>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">{b.commentary}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{b.bowler} to {b.striker} � {b.battingTeam} {b.scoreAfter?.runs}/{b.scoreAfter?.wickets}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="space-y-6">
        <Card className="p-5">
          <h2 className="text-lg font-semibold text-pitch-950 dark:text-white">Match info</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <InfoRow label="Match" value={`${match.teamA.name} vs ${match.teamB.name}`} />
            <InfoRow label="Venue" value={match.venue} />
            <InfoRow label="Format" value={match.format} />
            <InfoRow label="Series" value={match.series} />
            <InfoRow label="Status" value={match.result || (match.status === 'live' ? 'Live (demo simulation)' : match.status)} />
            <InfoRow label="Data source" value={match.isDemo ? 'Demo simulator (generated every 3s)' : 'Match feed'} />
          </dl>
        </Card>
        <Card className="p-5">
          <h2 className="text-lg font-semibold text-pitch-950 dark:text-white">Current players</h2>
          <div className="mt-4 space-y-3 text-sm">
            <InfoRow label="Striker" value={balls[0]?.striker || '�'} />
            <InfoRow label="Non-striker" value={balls[0]?.nonStriker || '�'} />
            <InfoRow label="Bowler" value={balls[0]?.bowler || '�'} />
          </div>
        </Card>
      </div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-pitch-900/8 pb-3 last:border-0 last:pb-0 dark:border-white/10">
      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="text-right font-medium text-pitch-950 dark:text-white">{value}</dd>
    </div>
  );
}

function ScorecardTab({ scorecard, loading }) {
  if (loading && !scorecard) return <Spinner label="Loading scorecard..." />;
  const innings = scorecard?.innings || [];
  if (!innings.length) return <EmptyState title="No scorecard yet" description="Scorecard will appear once deliveries are recorded." />;
  return (
    <div className="space-y-6">
      {innings.map((inn) => (
        <Card key={inn.innings} className="overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-pitch-900/10 bg-slate-50 px-5 py-4 dark:border-white/10 dark:bg-white/5">
            <div>
              <h3 className="text-lg font-semibold text-pitch-950 dark:text-white">{inn.battingTeam} Innings</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">vs {inn.bowlingTeam}</p>
            </div>
            <div className="text-right">
              <div className="font-display text-3xl leading-none text-pitch-950 dark:text-white">{inn.runs}/{inn.wickets}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{inn.overs} ov � RR {inn.runRate}</div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-pitch-900/10 text-left text-xs uppercase tracking-[0.14em] text-slate-500 dark:border-white/10 dark:text-slate-400">
                  <th className="px-5 py-3 font-semibold">Batter</th>
                  <th className="px-4 py-3 font-semibold">R</th>
                  <th className="px-4 py-3 font-semibold">B</th>
                  <th className="px-4 py-3 font-semibold">4s</th>
                  <th className="px-4 py-3 font-semibold">6s</th>
                  <th className="px-4 py-3 font-semibold">SR</th>
                </tr>
              </thead>
              <tbody>
                {inn.batters.map((b) => (
                  <tr key={b.name} className="border-b border-pitch-900/5 last:border-0 dark:border-white/5">
                    <td className="px-5 py-3">
                      <div className="font-medium text-pitch-950 dark:text-white">{b.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{b.dismissal}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-pitch-950 dark:text-white">{b.runs}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{b.balls}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{b.fours}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{b.sixes}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{b.strikeRate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-6 border-t border-pitch-900/10 p-5 lg:grid-cols-2 dark:border-white/10">
            <div>
              <h4 className="text-sm font-semibold text-pitch-950 dark:text-white mb-3">Bowling</h4>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                      <th className="py-2 pr-3 font-semibold">Bowler</th><th className="py-2 px-2 font-semibold">O</th><th className="py-2 px-2 font-semibold">R</th><th className="py-2 px-2 font-semibold">W</th><th className="py-2 px-2 font-semibold">Econ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inn.bowlers.map((bw) => (
                      <tr key={bw.name} className="border-t border-pitch-900/5 dark:border-white/5">
                        <td className="py-2 pr-3 font-medium text-pitch-950 dark:text-white">{bw.name}</td>
                        <td className="py-2 px-2 text-slate-600 dark:text-slate-300">{bw.overs}</td>
                        <td className="py-2 px-2 text-slate-600 dark:text-slate-300">{bw.runs}</td>
                        <td className="py-2 px-2 font-semibold text-pitch-950 dark:text-white">{bw.wickets}</td>
                        <td className="py-2 px-2 text-slate-600 dark:text-slate-300">{bw.economy}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="space-y-3">
              <div><h4 className="text-sm font-semibold text-pitch-950 dark:text-white">Extras</h4><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{inn.extras?.total ?? 0} (wd {inn.extras?.wides ?? 0}, nb {inn.extras?.noballs ?? 0}, b {inn.extras?.byes ?? 0}, lb {inn.extras?.legbyes ?? 0})</p></div>
              <div><h4 className="text-sm font-semibold text-pitch-950 dark:text-white">Fall of wickets</h4><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{inn.fallOfWickets?.length ? inn.fallOfWickets.map(f => `${f.score}/${f.wickets} (${f.batter}, ${f.over})`).join(' � ') : 'No wickets yet.'}</p></div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

function BallFeedTab({ balls }) {
  if (!balls.length) return <EmptyState title="No deliveries yet" description="The live feed will appear here as balls are recorded." />;
  return (
    <Card className="p-5">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-pitch-950 dark:text-white">Ball-by-ball commentary</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Newest deliveries first. Every event is stored with a sequence number.</p>
      </div>
      <div className="space-y-3">
        {balls.map((b) => (
          <div key={b.seq} className="flex gap-3 rounded-xl border border-pitch-900/8 p-3 hover:bg-slate-50/70 dark:border-white/10 dark:hover:bg-white/5">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg font-display text-lg ${b.isWicket ? 'bg-red-600 text-white' : b.runsOffBat >= 4 ? 'bg-lime-500 text-white' : 'bg-pitch-900 text-lime-400'}`}>
              {b.isWicket ? 'W' : b.totalRuns}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-pitch-800 dark:text-lime-300">Inn {b.innings} � {b.over}.{b.ball}</span>
                <span className="text-xs text-slate-400">seq {b.seq}</span>
                {b.extraType && <span className="chip bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/20">{b.extraType}</span>}
              </div>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">{b.commentary}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{b.bowler} to {b.striker} � Score: {b.scoreAfter?.runs}/{b.scoreAfter?.wickets}</p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}


function ThisOverStrip({ balls }) {
  if (!balls.length) return <p className="text-sm text-slate-500 dark:text-slate-400">Waiting for first ball...</p>;
  const last = balls[balls.length - 1];
  const overBalls = balls.filter(b => b.innings === last.innings && b.over === last.over);
  const slots = Array.from({ length: 6 });
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {slots.map((_, i) => {
          const b = overBalls[i];
          const label = !b ? '?' : b.isWicket ? 'W' : (b.extraType === 'wide' ? `Wd${b.totalRuns}` : b.extraType === 'noball' ? `Nb${b.totalRuns}` : String(b.totalRuns));
          const cls = !b
            ? 'bg-slate-100 text-slate-400 border-slate-200 dark:bg-white/5 dark:text-slate-500 dark:border-white/10'
            : b.isWicket
            ? 'bg-red-600 text-white border-red-600'
            : (b.runsOffBat >= 4 || b.totalRuns >= 4)
            ? 'bg-lime-500 text-white border-lime-500'
            : 'bg-pitch-900 text-lime-400 border-pitch-900';
          return (
            <div key={i} className={`h-12 min-w-12 px-2 rounded-full border flex items-center justify-center font-display text-xl ${cls}`} title={b ? b.commentary : 'Upcoming ball'}>
              {label}
            </div>
          );
        })}
        <div className="ml-auto flex items-center gap-4 text-sm">
          <div><span className="text-slate-500 dark:text-slate-400">Runs this over: </span><span className="font-semibold text-pitch-950 dark:text-white">{overBalls.reduce((s,b)=>s+(b.totalRuns||0),0)}</span></div>
          <div><span className="text-slate-500 dark:text-slate-400">Wkts: </span><span className="font-semibold text-pitch-950 dark:text-white">{overBalls.filter(b=>b.isWicket).length}</span></div>
        </div>
      </div>
    </div>
  );
}

function OverMomentum({ balls, innings }) {
  const innBalls = balls.filter(b => b.innings === innings);
  if (!innBalls.length) return <p className="text-sm text-slate-500 dark:text-slate-400">No over data yet.</p>;
  const byOver = new Map();
  for (const b of innBalls) {
    byOver.set(b.over, (byOver.get(b.over) || 0) + (b.totalRuns || 0));
  }
  const overs = [...byOver.entries()].sort((a,b)=>a[0]-b[0]).slice(-10);
  const max = Math.max(6, ...overs.map(o=>o[1]));
  return (
    <div>
      <div className="flex items-end gap-2 h-36">
        {overs.map(([over, runs]) => (
          <div key={over} className="flex-1 flex flex-col items-center gap-1">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{runs}</div>
            <div className="w-full rounded-t-md bg-lime-500/80 dark:bg-lime-500" style={{ height: `${Math.max(6, (runs/max)*100)}%` }} title={`Over ${over+1}: ${runs} runs`}></div>
            <div className="text-[10px] text-slate-400">{over+1}</div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Runs per over (last {overs.length} overs).</p>
    </div>
  );
}

function StatsTab({ match, scorecard, balls }) {
  const innings = scorecard?.innings || [];
  const lastOverRuns = (() => { if (!balls.length) return null; const last = balls[balls.length - 1]; return balls.filter(b => b.innings === last.innings && b.over === last.over).reduce((s, b) => s + (b.totalRuns || 0), 0); })();
  const totalSixes = balls.filter(b => b.runsOffBat === 6).length;
  const totalFours = balls.filter(b => b.runsOffBat === 4).length;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Total deliveries</p><p className="mt-2 font-display text-3xl text-pitch-950 dark:text-white">{balls.length}</p></Card>
        <Card className="p-4"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Boundaries</p><p className="mt-2 font-display text-3xl text-pitch-950 dark:text-white">{totalFours + totalSixes}</p><p className="text-xs text-slate-500 dark:text-slate-400">{totalFours} fours � {totalSixes} sixes</p></Card>
        <Card className="p-4"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Last over runs</p><p className="mt-2 font-display text-3xl text-pitch-950 dark:text-white">{lastOverRuns ?? '�'}</p></Card>
        <Card className="p-4"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Innings</p><p className="mt-2 font-display text-3xl text-pitch-950 dark:text-white">{match.innings}</p><p className="text-xs text-slate-500 dark:text-slate-400">{match.battingTeam} batting</p></Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {innings.map((inn) => (
          <Card key={inn.innings} className="p-5">
            <h3 className="text-lg font-semibold text-pitch-950 dark:text-white">{inn.battingTeam} batting snapshot</h3>
            <div className="mt-4 space-y-3">
              {inn.batters.map((b) => (
                <div key={b.name}>
                  <div className="flex items-center justify-between text-sm mb-1"><span className="font-medium text-pitch-950 dark:text-white">{b.name}</span><span className="text-slate-600 dark:text-slate-300">{b.runs} ({b.balls})</span></div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden"><div className="h-full rounded-full bg-lime-500" style={{ width: `${Math.min(100, (b.runs / Math.max(1, inn.runs || 1)) * 100)}%` }} /></div>
                </div>
              ))}
            </div>
          </Card>
        ))}
        {!innings.length && <EmptyState title="Stats will appear soon" description="Statistics are calculated from stored delivery events." />}
      </div>
    </div>
  );
}

function AICommentaryTab({ balls }) {
  if (!balls.length) return <EmptyState title="No AI commentary yet" description="AI commentary appears after deliveries are generated." />;
  return (
    <Card className="p-5">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-pitch-950 dark:text-white">AI commentary feed</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">One-line AI commentary generated from stored ball data. It never blocks the live score feed.</p>
      </div>
      <div className="space-y-3">
        {balls.map((b) => (
          <div key={b.seq} className="rounded-xl border border-pitch-900/8 p-4 dark:border-white/10">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-xs font-semibold text-pitch-800 dark:text-lime-300">Over {b.over}.{b.ball}</span>
              <span className="text-xs text-slate-400">#{b.seq}</span>
              <Badge tone={b.aiCommentary ? 'lime' : 'default'}>{b.aiCommentary ? 'AI' : 'fallback'}</Badge>
            </div>
            <p className="text-sm text-pitch-950 dark:text-slate-100">{b.aiCommentary || b.commentary}</p>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Fact: {b.bowler} to {b.striker}, {b.totalRuns} run(s), {b.isWicket ? `wicket (${b.wicketType})` : 'no wicket'}.</p>
          </div>
        ))}
      </div>
    </Card>
  );
}
