'use client';

import { motion } from 'framer-motion';
import { useKrikStore } from '@/store/useKrikStore';
import { cx } from '@/lib/format';
import TeamFlag from '@/components/TeamFlag';

function legalBalls(overs: string) {
  const [ov, b] = String(overs || '0.0').split('.').map(Number);
  return (Number.isFinite(ov) ? ov : 0) * 6 + (Number.isFinite(b) ? b : 0);
}

export default function ScoreHero() {
  const match = useKrikStore(s => s.match);
  const wsStatus = useKrikStore(s => s.wsStatus);
  const offline = useKrikStore(s => s.offline);
  if (!match) return null;

  const batting = match.teamA.shortName === match.battingTeam ? match.teamA : match.teamB;
  const bowling = match.teamA.shortName === match.bowlingTeam ? match.teamA : match.teamB;
  const score = match.score?.[match.battingTeam] || { runs: 0, wickets: 0, overs: '0.0', runRate: 0 };
  const other = match.score?.[match.bowlingTeam];
  const showOther = Boolean(other && (other.runs > 0 || other.wickets > 0 || other.overs !== '0.0' || match.innings === 2));
  const ballsLeft = Math.max(0, (match.oversLimit || 20) * 6 - legalBalls(score.overs));
  const runsNeeded = match.target != null ? Math.max(0, match.target - score.runs) : null;
  const statusLabel = offline ? 'Offline' : wsStatus === 'live' ? 'Live' : wsStatus === 'reconnecting' ? 'Reconnecting' : 'Connecting';
  const live = statusLabel === 'Live';

  return (
    <section aria-label="Live score" className="surface overflow-hidden">
      <div className="relative">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/photos/stadium-night.jpg" alt="" className="h-full w-full object-cover" loading="eager" />
          <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/92 to-white/75" />
        </div>

        <div className="relative p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium text-ink/70">{match.series}</p>
              <p className="mt-0.5 truncate text-[11px] text-ink/45">{match.venue}</p>
            </div>
            <span
              role="status"
              className={cx(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold',
                live ? 'bg-[#eef5f1] text-turf' : 'bg-[#f6f2e4] text-[#7a6520]'
              )}
            >
              <span className={cx('h-1.5 w-1.5 rounded-full', live ? 'bg-turf live-dot' : 'bg-[#c9a83a]')} />
              {statusLabel}
            </span>
          </div>

          <div className="mt-4 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <TeamFlag team={batting.shortName} alt={batting.name} className="w-7 shrink-0 rounded-[3px] ring-1 ring-ink/10 bg-white" />
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-ink/55">{batting.name}</p>
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <motion.p
                      key={`${score.runs}-${score.wickets}-${match.innings}`}
                      initial={{ opacity: 0.6, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className="number-tab text-[38px] font-semibold leading-none tracking-[-0.04em] text-ink sm:text-[44px]"
                    >
                      {score.runs}<span className="text-ink/30">/{score.wickets}</span>
                    </motion.p>
                    <p className="number-tab text-[13px] text-ink/50">({score.overs} ov)</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <p className="text-[10px] text-ink/40">{match.innings === 1 ? 'Yet to bat' : 'Bowling'}</p>
              <div className="mt-1 flex items-center justify-end gap-2">
                <span className="text-[13px] font-medium text-ink/75">{bowling.shortName}</span>
                <TeamFlag team={bowling.shortName} alt={bowling.name} className="w-6 rounded-[2px] ring-1 ring-ink/10 bg-white" />
              </div>
              {showOther && other && (
                <p className="number-tab mt-1 text-[11px] text-ink/45">{other.runs}/{other.wickets} ({other.overs})</p>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-ink/[0.07] pt-3 text-[11px]">
            <span className="text-ink/45">CRR <strong className="number-tab ml-1 font-semibold text-ink/80">{Number(score.runRate || 0).toFixed(2)}</strong></span>
            <span className="text-ink/45">Overs <strong className="number-tab ml-1 font-semibold text-ink/80">{score.overs}/{match.oversLimit}</strong></span>
            <span className="text-ink/45">{match.format} ? Innings {match.innings}</span>
            {match.result && <span className="font-medium text-turf">{match.result}</span>}
            {!match.result && match.target != null && runsNeeded != null && (
              <span className="font-medium text-ink/70">
                {runsNeeded === 0 ? 'Scores level' : `Need ${runsNeeded} from ${ballsLeft} balls`}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
