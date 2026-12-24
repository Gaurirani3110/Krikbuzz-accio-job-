'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import ScoreHero from '@/components/hub/ScoreHero';
import BallStage from '@/components/hub/BallStage';
import PredictionCard from '@/components/hub/PredictionCard';
import PlayersSection from '@/components/hub/PlayersSection';
// AskPanel is shown as a floating chat bubble globally
import ScorecardView from '@/components/ScorecardView';
import LeaderboardView from '@/components/LeaderboardView';
import TeamFlag from '@/components/TeamFlag';
import ImageCredit from '@/components/ImageCredit';
import { useKrikStore } from '@/store/useKrikStore';
import { useUiStore } from '@/store/useUiStore';
import { IconInfo, IconChat, IconTrophy, IconRefresh, IconBolt, IconChart, IconUsers } from '@/components/icons';
import type { Match, ScorecardInnings } from '@/lib/types';
import { ballLabel, ballToken, cx, initials, outcomeWord } from '@/lib/format';
import PlayerAvatar from '@/components/PlayerAvatar';

type MatchTab = 'live' | 'scorecard' | 'commentary' | 'predictions' | 'squads';

const TABS: { key: MatchTab; label: string; icon: typeof IconBolt }[] = [
  { key: 'live', label: 'Live', icon: IconBolt },
  { key: 'scorecard', label: 'Scorecard', icon: IconChart },
  { key: 'commentary', label: 'Commentary', icon: IconChat },
  { key: 'predictions', label: 'Predictions', icon: IconTrophy },
  { key: 'squads', label: 'Squads', icon: IconUsers },
];

function readTab(): MatchTab {
  if (typeof window === 'undefined') return 'live';
  const value = new URLSearchParams(window.location.search).get('view');
  return TABS.some(t => t.key === value) ? (value as MatchTab) : 'live';
}

function HubSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading match" role="status">
      <div className="skeleton h-40 rounded-[14px]" />
      <div className="skeleton h-56 rounded-[14px]" />
      <div className="skeleton h-44 rounded-[14px]" />
      <span className="sr-only">Loading live match data...</span>
    </div>
  );
}

function InningsRecapList() {
  const summaries = useKrikStore(s => s.summaries);
  if (!summaries.length) return null;
  return (
    <div className="space-y-4">
      {[...summaries].reverse().map((s) => (
        <section key={s.id || `${s.innings}-${s.cycle || 0}`} className="surface p-4 sm:p-5">
          <p className="text-[11px] font-medium text-ink/45">Innings {s.innings} summary</p>
          <p className="mt-2 text-[13px] leading-relaxed text-ink/72">{s.summary}</p>
          <ul className="mt-3 space-y-1.5">
            {s.highlights.map((h, i) => (
              <li key={i} className="flex gap-2.5 text-[12px] leading-relaxed text-ink/62">
                <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-turf/60" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function TopFansPreview() {
  const leaderboard = useKrikStore(s => s.leaderboard);
  const user = useKrikStore(s => s.user);
  return (
    <section aria-labelledby="top-fans-preview-title" className="surface p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium text-ink/45">Leaderboard</p>
          <h2 id="top-fans-preview-title" className="mt-0.5 text-[15px] font-semibold tracking-[-0.02em] text-ink">Top fans</h2>
        </div>
        <Link href="/leaderboard" className="text-[12px] font-medium text-turf hover:underline">View all</Link>
      </div>
      <LeaderboardView rows={leaderboard} highlightUserId={user?.id} limit={3} />
    </section>
  );
}

function CommentaryTab() {
  const balls = useKrikStore(s => s.balls);
  const summaries = useKrikStore(s => s.summaries);
  const notesEnabled = useKrikStore(s => s.prefs.aiEnabled);
  const latest = [...balls].sort((a, b) => b.seq - a.seq).slice(0, 160);

  return (
    <div className="grid gap-4 xl:grid-cols-12">
      <div className="min-w-0 space-y-4 xl:col-span-8">
        <section aria-label="Ball by ball commentary" className="surface overflow-hidden">
          <div className="flex items-end justify-between gap-2 border-b border-ink/[0.07] px-4 py-4 sm:px-5">
            <div>
              <p className="text-[11px] font-medium text-ink/45">Ball by ball</p>
              <h2 className="mt-0.5 text-[18px] font-semibold tracking-[-0.02em] text-ink">Commentary</h2>
            </div>
            <span className="text-[11px] text-ink/35">Latest first</span>
          </div>
          {latest.length === 0 ? (
            <p className="px-5 py-10 text-center text-[13px] text-ink/45">No balls yet. The first delivery appears in a few seconds.</p>
          ) : (
            <ol className="divide-y divide-ink/[0.06]">
              {latest.map((b) => (
                <li key={b.seq} className="px-4 py-3.5 sm:px-5">
                  <div className="flex items-start gap-3">
                    <span className={cx(
                      'flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full border px-1.5 text-[11px] font-semibold number-tab',
                      b.isWicket ? 'border-[#edd6d2] bg-[#fbefed] text-[#a94438]' : b.totalRuns >= 4 ? 'border-[#d5e6dd] bg-[#edf5f1] text-turf' : 'border-ink/[0.08] bg-[#f7f9f8] text-ink/60'
                    )}>
                      {ballToken(b)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                        <p className="text-[11px] font-medium text-ink/55">{ballLabel(b)} · {b.bowler} to {b.striker}</p>
                        <span className="number-tab text-[10px] text-ink/35">{b.scoreAfter?.battingTeam} {b.scoreAfter?.runs}/{b.scoreAfter?.wickets} ({b.scoreAfter?.overs})</span>
                      </div>
                      <p className="mt-1 text-[13px] leading-relaxed text-ink/75">
                        <span className="font-medium text-ink/85">{outcomeWord(b)}.</span> {b.commentary}
                      </p>
                      {notesEnabled && b.aiCommentary && (
                        <p className="mt-1.5 text-[11px] leading-relaxed text-ink/50">
                          <span className="font-medium text-ink/65">Match note:</span> {b.aiCommentary}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
      <aside className="min-w-0 space-y-4 xl:col-span-4">
        {summaries.length > 0 ? <InningsRecapList /> : (
          <div className="surface p-4 sm:p-5">
            <p className="text-[11px] font-medium text-ink/45">Innings summary</p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-ink/55">A short summary appears here when an innings ends.</p>
          </div>
        )}
        <div className="surface overflow-hidden">
          <div className="relative h-28 bg-[#e8eeea]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/photos/match-action.jpg" alt="Cricket match action on the field" className="h-full w-full object-cover" loading="lazy" />
          </div>
          <div className="p-4">
            <p className="text-[12px] leading-relaxed text-ink/55">Every delivery is stored with over, batter, bowler, extras, and score after the ball.</p>
          </div>
        </div>
      </aside>
    </div>
  );
}

function PredictionsTab() {
  const leaderboard = useKrikStore(s => s.leaderboard);
  const user = useKrikStore(s => s.user);
  return (
    <div className="grid gap-4 xl:grid-cols-12">
      <div className="min-w-0 space-y-4 xl:col-span-5">
        <PredictionCard />
        <div className="surface p-4 sm:p-5">
          <p className="text-[11px] font-medium text-ink/45">How scoring works</p>
          <ul className="mt-2.5 space-y-2 text-[12px] leading-relaxed text-ink/60">
            <li>Exact bucket: <strong className="font-semibold text-ink/80">10 points</strong>.</li>
            <li>Adjacent bucket: <strong className="font-semibold text-ink/80">3 points</strong>.</li>
            <li>One pick per fan per over. Picks lock when the over starts.</li>
          </ul>
        </div>
      </div>
      <div className="min-w-0 xl:col-span-7">
        <section aria-labelledby="pred-leaderboard-title" className="surface p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-ink/45">Live standings</p>
              <h2 id="pred-leaderboard-title" className="mt-0.5 text-[18px] font-semibold tracking-[-0.02em] text-ink">Leaderboard</h2>
            </div>
            <Link href={user ? '/profile' : '/join'} className="btn-ghost !px-3 !py-1.5 !text-[11px]">{user ? 'Profile' : 'Sign in'}</Link>
          </div>
          <LeaderboardView rows={leaderboard} highlightUserId={user?.id} />
        </section>
      </div>
    </div>
  );
}

function buildSquads(match: Match, scorecard: ScorecardInnings[]) {
  return [match.teamA, match.teamB].map((team) => {
    const people = new Map<string, string>();
    const battingInn = scorecard.find(i => i.battingTeam === team.shortName);
    battingInn?.batters.forEach(b => people.set(b.name, 'Batter'));
    scorecard.filter(i => i.bowlingTeam === team.shortName).forEach(i => {
      i.bowlers.forEach(b => { if (!people.has(b.name)) people.set(b.name, 'Bowler'); });
    });
    if (team.shortName === match.battingTeam) {
      if (match.striker && !people.has(match.striker)) people.set(match.striker, 'Batter');
      if (match.nonStriker && !people.has(match.nonStriker)) people.set(match.nonStriker, 'Batter');
    }
    if (team.shortName === match.bowlingTeam && match.bowler && !people.has(match.bowler)) people.set(match.bowler, 'Bowler');
    return { team, players: [...people.entries()].map(([name, role]) => ({ name, role })) };
  });
}

function SquadsTab() {
  const match = useKrikStore(s => s.match);
  const scorecard = useKrikStore(s => s.scorecard);
  if (!match) return null;
  const squads = buildSquads(match, scorecard);
  return (
    <div className="space-y-4">
      <p className="text-[12px] leading-relaxed text-ink/50">Players appear here as they are recorded in the match feed.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        {squads.map(({ team, players }) => (
          <section key={team.shortName} className="surface overflow-hidden" aria-label={`${team.name} squad`}>
            <div className="flex items-center justify-between gap-2 border-b border-ink/[0.07] px-4 py-4">
              <div className="flex items-center gap-3">
                <TeamFlag team={team.shortName} alt={team.name} className="w-7 rounded-[3px] ring-1 ring-ink/10" />
                <div>
                  <p className="text-[11px] font-medium text-ink/45">Squad</p>
                  <h2 className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-ink">{team.name}</h2>
                </div>
              </div>
              <span className="text-[11px] text-ink/35">{players.length} players</span>
            </div>
            {players.length === 0 ? (
              <p className="px-5 py-8 text-center text-[12px] text-ink/45">Players will appear after the first ball.</p>
            ) : (
              <ul className="divide-y divide-ink/[0.06]">
                {players.map((p) => (
                  <li key={p.name} className="flex items-center gap-3 px-4 py-2.5">
                    <PlayerAvatar name={p.name} team={team.shortName} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-ink/82">{p.name}</p>
                      <p className="text-[10px] text-ink/40">{p.role}</p>
                    </div>
                    <span className="text-[10px] font-medium text-ink/35">{team.shortName}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

export default function Hub() {
  const match = useKrikStore(s => s.match);
  const loading = useKrikStore(s => s.loading);
  const error = useKrikStore(s => s.error);
  const offline = useKrikStore(s => s.offline);
  const user = useKrikStore(s => s.user);
  const prefs = useKrikStore(s => s.prefs);
  const scorecard = useKrikStore(s => s.scorecard);
  const startLive = useKrikStore(s => s.startLive);
  const stopLive = useKrikStore(s => s.stopLive);
  const fetchScorecard = useKrikStore(s => s.fetchScorecard);
  const openAuth = useUiStore(s => s.openAuth);
  const [tab, setTab] = useState<MatchTab>('live');
  const touch = useRef<{ x: number; y: number } | null>(null);
  const tabsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTab(readTab());
    const onPop = () => setTab(readTab());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const selectTab = useCallback((next: MatchTab) => {
    setTab(next);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (next === 'live') url.searchParams.delete('view');
      else url.searchParams.set('view', next);
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);

  function onTabKey(e: React.KeyboardEvent) {
    const i = TABS.findIndex(t => t.key === tab);
    let next: MatchTab | null = null;
    if (e.key === 'ArrowRight') next = TABS[(i + 1) % TABS.length].key;
    if (e.key === 'ArrowLeft') next = TABS[(i - 1 + TABS.length) % TABS.length].key;
    if (e.key === 'Home') next = TABS[0].key;
    if (e.key === 'End') next = TABS[TABS.length - 1].key;
    if (next) {
      e.preventDefault();
      selectTab(next);
      tabsRef.current?.querySelector<HTMLButtonElement>(`#tab-${next}`)?.focus();
    }
  }

  function onTouchStart(e: React.TouchEvent) {
    if ((e.target as HTMLElement).closest('[data-no-swipe]')) { touch.current = null; return; }
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  }
  function onTouchEnd(e: React.TouchEvent) {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    const i = TABS.findIndex(x => x.key === tab);
    const nextIndex = dx < 0 ? Math.min(i + 1, TABS.length - 1) : Math.max(i - 1, 0);
    if (nextIndex !== i) selectTab(TABS[nextIndex].key);
  }

  function retry() { stopLive(); startLive('demo'); }

  return (
    <main className="min-h-dvh bg-[#f6f8f6] pb-24 md:pb-8">
      <div className="mx-auto w-full max-w-[1240px] px-4 pt-3 md:px-6 md:pt-5 xl:px-8">
        <header className="mb-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-ink/45 md:hidden">Krikbuzz Live</p>
            <p className="truncate text-[13px] font-medium text-ink/70 md:text-[12px]">
              {match ? `${match.teamA.shortName} vs ${match.teamB.shortName}` : 'Live match centre'}
              {match?.venue ? <span className="hidden text-ink/40 sm:inline"> · {match.venue}</span> : null}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link href="/about#demo" aria-label="About the demo" className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink/10 bg-white text-ink/50 hover:text-ink">
              <IconInfo className="h-4 w-4" />
            </Link>
            {user ? (
              <Link href="/profile" className="flex min-h-[36px] items-center gap-2 rounded-lg border border-ink/10 bg-white px-2.5 py-1.5 text-[12px] font-medium text-ink/75 hover:border-ink/20">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-turf/10 text-[9px] font-semibold text-turf">{initials(user.name)}</span>
                <span className="hidden max-w-[90px] truncate sm:inline">{user.name.split(' ')[0]}</span>
              </Link>
            ) : (
              <button type="button" onClick={() => openAuth()} className="btn-primary !min-h-[36px] !px-3 !py-1.5 !text-[12px]">Sign in</button>
            )}
          </div>
        </header>

        {offline && (
          <div role="status" className="mb-4 rounded-xl border border-[#eadfba] bg-[#fbf7ea] px-4 py-3 text-[12px] text-ink/70">
            You are offline. Showing the last saved data. <Link href="/offline" className="font-medium text-turf underline underline-offset-2">Open offline scorecard</Link>
          </div>
        )}

        {loading && !match && <HubSkeleton />}

        {!loading && error && !match && (
          <section role="alert" className="surface mt-6 p-8 text-center">
            <p className="text-[17px] font-semibold tracking-tight text-ink">Could not load the match</p>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-ink/55">{error} The server may be starting up. Try again in a moment.</p>
            <button type="button" onClick={retry} className="btn-primary mt-4">Try again</button>
          </section>
        )}

        {match && (
          <>
            <div className="grid gap-4 xl:grid-cols-12">
              <div className="min-w-0 xl:col-span-8"><ScoreHero /></div>
              <div className="surface relative hidden overflow-hidden xl:col-span-4 xl:block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/photos/stadium-night.jpg" alt="Cricket stadium under floodlights" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent" />
                <div className="relative flex h-full min-h-[164px] flex-col justify-end p-4">
                  <p className="text-[11px] font-medium text-white/75">Match centre</p>
                  <p className="mt-1 text-[14px] font-semibold text-white">{match.series}</p>
                </div>
                <ImageCredit light source="Night cricket match at Narendra Modi Stadium" author="Shlok Shlok" license="Pexels License, free to use" href="https://www.pexels.com/photo/night-cricket-match-at-narendra-modi-stadium-36230651/" className="absolute right-3 top-3 z-20" />
              </div>
            </div>

            <div className="sticky top-0 z-20 -mx-4 mt-4 border-b border-ink/[0.08] bg-[#f6f8f6]/95 px-4 backdrop-blur md:-mx-6 md:top-14 md:px-6 lg:top-0 xl:-mx-8 xl:px-8">
              <div ref={tabsRef} role="tablist" aria-label="Match views" onKeyDown={onTabKey} className="grid grid-cols-5">
                {TABS.map(({ key, label, icon: Icon }) => {
                  const active = tab === key;
                  return (
                    <button key={key} id={`tab-${key}`} type="button" role="tab" aria-selected={active} aria-controls={`panel-${key}`} tabIndex={active ? 0 : -1} onClick={() => selectTab(key)}
                      className={cx('relative flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-medium transition-colors sm:text-[11px]', active ? 'text-turf' : 'text-ink/45 hover:text-ink/75')}>
                      <Icon className="h-4 w-4" />
                      <span className="max-w-full truncate">{label}</span>
                      {active && <motion.span layoutId="match-tab-underline" className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-turf" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
              <motion.div key={tab} id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                {tab === 'live' && (
                  <div className="grid gap-4 xl:grid-cols-12">
                    <div className="min-w-0 space-y-4 xl:col-span-8">
                      <BallStage />
                      <PlayersSection />
                      {/* Match Q&A moved to floating chat bubble */}
                    </div>
                    <aside className="min-w-0 space-y-4 xl:col-span-4" aria-label="Predictions and leaderboard">
                      <PredictionCard />
                      <TopFansPreview />
                      {prefs.chatEnabled && (
                        <Link href="/fan-zone#chat" className="surface flex items-center justify-between gap-3 px-4 py-3.5 text-[13px] font-medium text-ink/75 hover:border-turf/25 hover:text-turf">
                          <span className="flex items-center gap-2.5"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f3f7f5] text-turf"><IconChat className="h-4 w-4" /></span>Fan chat</span>
                          <span className="text-[12px] text-turf">Open</span>
                        </Link>
                      )}
                    </aside>
                  </div>
                )}

                {tab === 'scorecard' && (
                  <div className="grid gap-4 xl:grid-cols-12">
                    <div className="min-w-0 space-y-3 xl:col-span-8">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-ink">Scorecard</h2>
                        <button type="button" onClick={() => void fetchScorecard()} className="btn-ghost !px-3 !py-2 !text-[12px]"><IconRefresh className="h-3.5 w-3.5" /> Refresh</button>
                      </div>
                      <ScorecardView innings={scorecard} live />
                    </div>
                    <aside className="min-w-0 space-y-4 xl:col-span-4">
                      <div className="surface p-4">
                        <p className="text-[11px] font-medium text-ink/45">Scorecard notes</p>
                        <p className="mt-1.5 text-[12px] leading-relaxed text-ink/55">Figures are calculated from stored ball records. Wides do not count as balls faced.</p>
                      </div>
                      <InningsRecapList />
                    </aside>
                  </div>
                )}

                {tab === 'commentary' && <CommentaryTab />}
                {tab === 'predictions' && <PredictionsTab />}
                {tab === 'squads' && <SquadsTab />}
              </motion.div>

              <p className="mt-4 text-center text-[10px] text-ink/35 md:hidden">Swipe left or right to switch tabs.</p>

              <footer className="mt-8 flex flex-col items-center gap-2 border-t border-ink/[0.07] pt-4 text-center sm:flex-row sm:justify-between sm:text-left">
                <p className="text-[11px] text-ink/40">Live demo match. Ball data is stored and synced in real time.</p>
                <div className="flex items-center gap-4 text-[11px] font-medium">
                  <Link href="/about" className="text-turf hover:underline">About</Link>
                  <Link href="/matches" className="text-ink/50 hover:text-ink">All matches</Link>
                </div>
              </footer>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
