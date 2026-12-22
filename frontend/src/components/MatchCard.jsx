import React from 'react';
import { Link } from 'react-router-dom';
import { Badge } from './ui';

export function MatchCard({ match }) {
  const a = match.teamA;
  const b = match.teamB;
  const scoreA = match.score?.[a.shortName];
  const scoreB = match.score?.[b.shortName];
  const isLive = match.status === 'live';
  const isDemo = match.isDemo;

  return (
    <Link to={`/match/${match.matchId}`} className="card block p-5 transition hover:-translate-y-0.5 hover:shadow-lg dark:hover:border-lime-500/20">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {isLive ? <Badge tone="live"><span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />LIVE</Badge> : match.status === 'upcoming' ? <Badge tone="upcoming">UPCOMING</Badge> : <Badge tone="done">COMPLETED</Badge>}
          {isDemo && <Badge tone="demo">DEMO DATA</Badge>}
          <span className="text-xs text-slate-500 dark:text-slate-400">{match.format} • {match.series}</span>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">{match.venue}</span>
      </div>

      <div className="mt-5 space-y-3">
        <TeamRow team={a} score={scoreA} highlight={match.battingTeam === a.shortName && isLive} />
        <TeamRow team={b} score={scoreB} highlight={match.battingTeam === b.shortName && isLive} />
      </div>

      <div className="mt-4 flex items-center justify-between gap-4 border-t border-pitch-900/10 dark:border-white/10 pt-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {match.result ? match.result : isLive ? <><span className="inline-block h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse mr-2 align-middle"></span>{match.battingTeam} batting • {match.score?.[match.battingTeam]?.overs || '0.0'} ov</> : 'Match starts soon'}
        </p>
        <span className="text-sm font-semibold text-pitch-800 dark:text-lime-400">Open ?</span>
      </div>
    </Link>
  );
}

function TeamRow({ team, score, highlight }) {
  const hasScore = score && (score.overs !== '0.0' || score.runs > 0 || score.wickets > 0);
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <img src={team.logo} alt={`${team.name} flag`} className="h-8 w-12 rounded object-cover border border-pitch-900/10 dark:border-white/10 bg-slate-100" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className={`font-semibold ${highlight ? 'text-pitch-950 dark:text-lime-300' : 'text-slate-700 dark:text-slate-200'}`}>{team.shortName}</span>
            <span className="truncate text-sm text-slate-500 dark:text-slate-400">{team.name}</span>
            {highlight && <span className="hidden sm:inline-flex text-[10px] font-semibold uppercase tracking-wide text-pitch-700 dark:text-lime-400">• batting</span>}
          </div>
        </div>
      </div>
      <div className="text-right">
        {hasScore ? (
          <>
            <div className="font-display text-2xl leading-none text-pitch-950 dark:text-white">{score.runs}/{score.wickets}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{score.overs} ov</div>
          </>
        ) : (
          <div className="text-sm text-slate-400">Yet to bat</div>
        )}
      </div>
    </div>
  );
}
