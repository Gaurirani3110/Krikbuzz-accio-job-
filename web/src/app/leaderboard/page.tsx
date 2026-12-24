'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import LeaderboardView from '@/components/LeaderboardView';
import { useKrikStore } from '@/store/useKrikStore';
import { IconRefresh, IconTrophy, IconBolt } from '@/components/icons';

export default function LeaderboardPage() {
  const leaderboard = useKrikStore(s => s.leaderboard);
  const user = useKrikStore(s => s.user);
  const fetchLeaderboard = useKrikStore(s => s.fetchLeaderboard);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    void fetchLeaderboard();
  }, [fetchLeaderboard]);

  async function refresh() {
    setRefreshing(true);
    try { await fetchLeaderboard(); } finally { setRefreshing(false); }
  }

  const me = user ? leaderboard.find(r => r.userId === user.id) : null;

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[1240px] px-4 pb-28 pt-4 md:px-6 md:pb-10 md:pt-5 xl:px-8">

      <div className="mx-auto max-w-3xl">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[10px] font-medium text-ink/40">
              <IconTrophy className="h-3.5 w-3.5 text-turf" /> Prediction standings
            </p>
            <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.035em] text-ink">Leaderboard</h1>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink/55">
              Points are added when an over ends. Exact bucket: <strong className="font-medium text-ink/80">10</strong>. Adjacent bucket: <strong className="font-medium text-ink/80">3</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refresh()}
            aria-label="Refresh leaderboard"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink/[0.08] bg-white text-ink/55 transition-colors hover:border-ink/20 hover:text-ink"
          >
            <IconRefresh className={refreshing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
          </button>
        </div>

        {user && (
          <div className="surface mb-4 flex items-center justify-between gap-3 px-4 py-3.5">
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-ink/40">Your position</p>
              <p className="mt-0.5 truncate text-[13px] font-medium text-ink/80">
                {me ? `#${me.rank} - ${me.name}` : `${user.name} - no scored over yet`}
              </p>
            </div>
            <p className="number-tab shrink-0 text-[22px] font-semibold leading-none tracking-tight text-ink">{me ? me.points : 0} <span className="text-[11px] font-medium text-ink/40">pts</span></p>
          </div>
        )}

        <section className="surface p-4 md:p-5" aria-label="Full prediction leaderboard">
          <LeaderboardView rows={leaderboard} highlightUserId={user?.id} />
        </section>

        {!leaderboard.length && (
          <div className="mt-4 text-center">
            <Link href="/" className="btn-primary"><IconBolt className="h-4 w-4" /> Open live match</Link>
          </div>
        )}
        {leaderboard.length > 0 && !user && (
          <p className="mt-4 rounded-xl bg-white px-3.5 py-2.5 text-center text-[11px] text-ink/45">
            Sign in on the match view to appear on the board.
          </p>
        )}
      </div>
    </main>
  );
}
