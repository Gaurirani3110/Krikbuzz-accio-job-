'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import TeamFlag from '@/components/TeamFlag';
import { apiRequest } from '@/lib/api';
import type { Match } from '@/lib/types';
import { cx, formatDateTime } from '@/lib/format';
import { IconLive, IconCalendar, IconTrophy, IconRefresh } from '@/components/icons';

function TeamLine({ team, muted = false }: { team: Match['teamA']; muted?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <TeamFlag team={team.shortName} alt="" className={cx('w-6 shrink-0 rounded-[3px] ring-1 ring-ink/10', muted && 'opacity-70')} />
      <span className={cx('text-[13px] font-medium', muted ? 'text-ink/55' : 'text-ink/85')}>{team.shortName}</span>
      <span className="truncate text-[11px] text-ink/40">{team.name}</span>
    </span>
  );
}

export default function MatchesPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<Match[]>('/api/matches', { token: null });
      setMatches(Array.isArray(data) ? data : []);
    } catch (e) {
      setError((e as Error).message || 'Could not load matches.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const demo = matches.find(m => m.matchId === 'demo');
  const others = matches.filter(m => m.matchId !== 'demo');

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[1240px] px-4 pb-28 pt-4 md:px-6 md:pb-10 md:pt-5 xl:px-8">

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-medium text-ink/40">Match centre</p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.035em] text-ink">Matches</h1>
          <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-ink/50">
            The demo match is live and keeps updating. Other cards are sample fixtures.
          </p>
        </div>
        <Link href="/" className="btn-ghost !px-3 !py-1.5 !text-[11px]">Open match view</Link>
      </div>

      {loading && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading matches">
          <div className="skeleton h-52 rounded-[16px]" />
          <div className="skeleton h-40 rounded-[16px]" />
          <div className="skeleton h-40 rounded-[16px]" />
        </div>
      )}

      {!loading && error && (
        <section role="alert" className="surface max-w-xl p-7 text-center">
          <p className="text-[15px] font-semibold text-ink">Could not load matches</p>
          <p className="mt-1.5 text-[12px] text-ink/50">{error}</p>
          <button type="button" onClick={() => void load()} className="btn-primary mt-4">
            <IconRefresh className="h-4 w-4" /> Try again
          </button>
        </section>
      )}

      {!loading && !error && (
        <div className="space-y-4">
          {demo && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
              <Link href="/" className="block">
                <article className="surface relative overflow-hidden p-5 transition-colors hover:border-turf/25 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fbf0ed] px-2.5 py-1 text-[10px] font-medium text-iron">
                      <span className="h-1.5 w-1.5 rounded-full bg-iron live-dot" /> Live demo
                    </span>
                    <span className="text-[10px] font-medium text-turf">Open match view </span>
                  </div>
                  <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-2.5">
                      <TeamLine team={demo.teamA} />
                      <TeamLine team={demo.teamB} muted />
                    </div>
                    <div className="text-right">
                      <p className="number-tab text-[42px] font-semibold leading-none tracking-[-0.04em] text-ink">
                        {demo.score?.[demo.battingTeam]?.runs ?? 0}<span className="text-ink/30">/{demo.score?.[demo.battingTeam]?.wickets ?? 0}</span>
                      </p>
                      <p className="number-tab mt-1.5 text-[10px] font-medium text-ink/40">
                        {demo.battingTeam} - {demo.score?.[demo.battingTeam]?.overs || '0.0'} overs
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 flex items-center gap-1.5 border-t border-ink/[0.06] pt-3 text-[11px] text-ink/40">
                    <IconLive className="h-3.5 w-3.5 text-iron" /> {demo.series} - {demo.venue}
                  </p>
                </article>
              </Link>
            </motion.div>
          )}

          {others.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {others.map((m, i) => {
                const upcoming = m.status === 'upcoming';
                return (
                  <motion.article
                    key={m.matchId}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1], delay: i * 0.04 }}
                    className="surface flex flex-col p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={cx('chip', upcoming && 'bg-[#fff5d6] text-ink/65')}>
                        {upcoming ? <IconCalendar className="h-3 w-3" /> : <IconTrophy className="h-3 w-3" />} {m.status}
                      </span>
                      <span className="text-[10px] font-medium text-ink/35">{m.format} - sample</span>
                    </div>
                    <h2 className="mt-3 text-[17px] font-semibold tracking-[-0.02em] text-ink">
                      {m.teamA.shortName} <span className="font-normal text-ink/30">vs</span> {m.teamB.shortName}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-ink/40">{m.venue}</p>
                    {upcoming ? (
                      <div className="mt-3 rounded-xl bg-[#f8fafc] px-3 py-2.5 text-[11px] text-ink/50">
                        <span className="block font-medium text-ink/80">{formatDateTime(m.startTime)}</span>
                        Starts soon
                      </div>
                    ) : (
                      <div className="mt-3">
                        <p className="text-[12px] font-medium text-ink/75">{m.result}</p>
                        {m.score && (
                          <div className="number-tab mt-2 flex flex-wrap gap-1.5 text-[10px] text-ink/50">
                            <span className="rounded-full bg-[#f8fafc] px-2 py-1">{m.teamA.shortName} {m.score[m.teamA.shortName]?.runs}/{m.score[m.teamA.shortName]?.wickets} ({m.score[m.teamA.shortName]?.overs})</span>
                            <span className="rounded-full bg-[#f8fafc] px-2 py-1">{m.teamB.shortName} {m.score[m.teamB.shortName]?.runs}/{m.score[m.teamB.shortName]?.wickets} ({m.score[m.teamB.shortName]?.overs})</span>
                          </div>
                        )}
                      </div>
                    )}
                    <p className="mt-auto pt-4 text-[10px] leading-relaxed text-ink/35">Sample fixture for the match list. Only the live demo has a running simulator.</p>
                  </motion.article>
                );
              })}
            </div>
          )}

          {!demo && !others.length && (
            <div className="surface-flat p-8 text-center text-[12px] text-ink/45">No matches are available yet.</div>
          )}
        </div>
      )}
    </main>
  );
}
