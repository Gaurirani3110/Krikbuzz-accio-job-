'use client';

import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useKrikStore } from '@/store/useKrikStore';
import { ballLabel, ballToken, cx, outcomeWord } from '@/lib/format';

function tone(b: { isWicket: boolean; totalRuns: number }) {
  if (b.isWicket) return { chip: 'bg-[#fbefed] text-[#a94438] border-[#edd6d2]', text: 'text-[#b34a3c]', track: 'bg-[#e9cfc9]' };
  if (b.totalRuns >= 4) return { chip: 'bg-[#edf5f1] text-turf border-[#d5e6dd]', text: 'text-turf', track: 'bg-[#cfe2d7]' };
  if (b.totalRuns === 0) return { chip: 'bg-[#f5f7f6] text-ink/55 border-[#e3e8e5]', text: 'text-ink', track: 'bg-[#dde5e0]' };
  return { chip: 'bg-[#fafaf7] text-ink/75 border-[#e7e5da]', text: 'text-ink', track: 'bg-[#e3e7da]' };
}

export default function BallStage() {
  const lastEvent = useKrikStore(s => s.lastBallEvent);
  const match = useKrikStore(s => s.match);
  const balls = useKrikStore(s => s.balls);
  const notesEnabled = useKrikStore(s => s.prefs.aiEnabled);
  const reducePref = useKrikStore(s => s.prefs.reduceMotion);
  const systemReduce = useReducedMotion();
  const reduce = reducePref || Boolean(systemReduce);
  const ball = lastEvent?.ball || null;

  const inningsBalls = match ? balls.filter(b => b.innings === match.innings) : [];
  const latestOver = inningsBalls.length ? inningsBalls[inningsBalls.length - 1].over : 0;
  const currentBalls = inningsBalls.filter(b => b.over === latestOver);
  const inProgress = match ? latestOver === match.currentOver && match.currentBallInOver > 0 : false;
  const overRuns = currentBalls.reduce((sum, b) => sum + b.totalRuns, 0);
  const note = notesEnabled && ball ? (ball.aiCommentary || '') : '';
  const t = ball ? tone(ball) : null;

  return (
    <section aria-label="Current ball" className="surface overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-ink/45">Current ball</p>
          <p className="mt-0.5 truncate text-[13px] font-medium text-ink/80">
            {match?.bowler || ball?.bowler || 'Bowler'} to {match?.striker || ball?.striker || 'batter'}
          </p>
        </div>
        <span className="text-[11px] text-ink/40">{match?.format || 'T20'}</span>
      </div>

      <div className="px-4 py-3 sm:px-5">
        {!ball ? (
          <div className="rounded-xl border border-ink/[0.07] bg-[#fafcfb] px-4 py-6 text-center">
            <span className="spinner mb-2 inline-block" />
            <p className="text-[12px] font-medium text-ink/55">Waiting for next ball</p>
          </div>
        ) : (
          <div className="rounded-xl border border-ink/[0.07] bg-[#fafcfb] p-3 sm:p-4">
            <div className="flex items-center gap-3">
              <AnimatePresence mode="wait">
                <motion.div
                  key={lastEvent?.key ?? ball.seq}
                  initial={reduce ? false : { scale: 0.85, opacity: 0.4 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-[15px] font-semibold number-tab', t?.chip)}
                  aria-label={`Outcome ${ballToken(ball)}`}
                >
                  {ballToken(ball)}
                </motion.div>
              </AnimatePresence>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-[10px] font-medium text-ink/40">Ball {ballLabel(ball)}</p>
                  {ball.isWicket && <span className="rounded-full bg-[#fbefed] px-1.5 py-0.5 text-[9px] font-semibold text-[#a94438]">Wicket</span>}
                </div>
                <p className={cx('mt-0.5 text-[18px] font-semibold leading-tight tracking-[-0.02em]', t?.text)}>{outcomeWord(ball)}</p>
                <p className="mt-0.5 truncate text-[11px] text-ink/45">{ball.bowler} to {ball.striker}</p>
              </div>
            </div>

            {/* simple delivery gesture */}
            <div className="mt-3" aria-hidden="true">
              <div className="relative h-2 overflow-hidden rounded-full bg-ink/[0.06]">
                <motion.div
                  key={`track-${lastEvent?.key ?? ball.seq}`}
                  className={cx('absolute inset-y-0 left-0 rounded-full', t?.track || 'bg-turf/20')}
                  initial={reduce ? { width: '100%' } : { width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: reduce ? 0 : 0.45, ease: 'easeOut' }}
                />
                <motion.div
                  key={`dot-${lastEvent?.key ?? ball.seq}`}
                  className={cx('absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full shadow-sm', ball.isWicket ? 'bg-[#c84a3b]' : ball.totalRuns >= 4 ? 'bg-turf' : 'bg-ink/35')}
                  initial={reduce ? { left: 'calc(100% - 10px)', opacity: 1 } : { left: '0%', opacity: 0.7 }}
                  animate={{ left: 'calc(100% - 10px)', opacity: 1 }}
                  transition={{ duration: reduce ? 0 : 0.45, ease: [0.2, 0.7, 0.2, 1] }}
                />
              </div>
              <div className="mt-1 flex justify-between text-[9px] text-ink/30">
                <span>Bowler</span>
                <span>Batter</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-ink/[0.07] px-4 py-3.5 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-medium text-ink/45">{inProgress ? 'This over' : `Over ${latestOver + 1}`}</p>
          <p className="number-tab text-[11px] text-ink/45">{overRuns} run{overRuns === 1 ? '' : 's'}</p>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5" aria-label={`Balls in over ${latestOver + 1}`}>
          {currentBalls.length === 0 ? (
            <span className="text-[11px] text-ink/35">No balls yet.</span>
          ) : (
            currentBalls.map((b) => {
              const chip = b.isWicket ? 'bg-[#fbefed] text-[#a94438] border-[#edd6d2]' : b.totalRuns >= 4 ? 'bg-[#edf5f1] text-turf border-[#d5e6dd]' : b.totalRuns === 0 ? 'bg-[#f5f7f6] text-ink/55 border-[#e3e8e5]' : 'bg-[#fafaf7] text-ink/75 border-[#e7e5da]';
              return (
                <span key={b.seq} title={`${ballLabel(b)} ${outcomeWord(b)}`} className={cx('flex h-7 min-w-7 items-center justify-center rounded-full border px-1.5 text-[11px] font-semibold number-tab', chip)}>
                  {ballToken(b)}
                </span>
              );
            })
          )}
        </div>

        {ball && (
          <div className="mt-3 border-t border-ink/[0.06] pt-3">
            <p className="text-[12px] leading-relaxed text-ink/70">{ball.commentary}</p>
            {notesEnabled && note && (
              <p className="mt-1.5 text-[11px] leading-relaxed text-ink/50">
                <span className="font-medium text-ink/65">Match note:</span> {note}
              </p>
            )}
          </div>
        )}
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {ball ? `Ball ${ballLabel(ball)}. ${outcomeWord(ball)}. ${ball.totalRuns} run${ball.totalRuns === 1 ? '' : 's'}. ${ball.commentary}` : 'Waiting for the next ball.'}
      </p>
    </section>
  );
}
