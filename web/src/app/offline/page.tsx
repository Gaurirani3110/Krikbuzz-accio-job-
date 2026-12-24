'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ScorecardView from '@/components/ScorecardView';
import type { Match, ScorecardInnings } from '@/lib/types';
import { IconRefresh, IconArrowLeft } from '@/components/icons';
import { formatDateTime } from '@/lib/format';

interface CachedScorecard {
  scorecard: ScorecardInnings[];
  matchId?: string;
  savedAt?: number;
  match?: Match | null;
}

export default function OfflinePage() {
  const [loaded, setLoaded] = useState(false);
  const [cache, setCache] = useState<CachedScorecard | null>(null);
  const [match, setMatch] = useState<Match | null>(null);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('kb_last_scorecard');
      if (raw) {
        const parsed = JSON.parse(raw) as CachedScorecard;
        if (parsed && Array.isArray(parsed.scorecard)) setCache(parsed);
        if (parsed?.match) setMatch(parsed.match);
      }
      if (!match) {
        const rawMatch = window.localStorage.getItem('kb_last_match');
        if (rawMatch) setMatch(JSON.parse(rawMatch) as Match);
      }
    } catch { /* ignore corrupt cache */ }
    setOnline(navigator.onLine);
    setLoaded(true);
  }, [match]);

  const scorecard = cache?.scorecard || [];

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[860px] px-4 pb-16 pt-5 md:px-6 md:pt-8">
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 flex items-center justify-between gap-2">
          <Link href="/" className="btn-ghost !px-3 !py-2 !text-[11px]"><IconArrowLeft className="h-4 w-4" /> Match view</Link>
        </header>

        <div className="mb-5">
          <span className={online ? 'chip bg-[#eef6f1] text-turf' : 'chip bg-[#fff5d6] text-ink/65'}>{online ? 'Back online' : 'Offline mode'}</span>
          <h1 className="mt-2 text-[26px] font-semibold tracking-[-0.035em] text-ink">Offline scorecard</h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink/50">
            {online ? 'You are online again. Open the match view for real-time balls.' : 'No connection. This is the last scorecard saved on this device.'}
          </p>
        </div>

        {!loaded ? (
          <div className="skeleton h-48 rounded-[16px]" role="status" aria-label="Loading saved scorecard" />
        ) : scorecard.length === 0 ? (
          <section className="surface p-7 text-center">
            <p className="text-[15px] font-semibold tracking-tight text-ink">No saved scorecard yet</p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-ink/50">
              Open the live match while online once. The latest scorecard will be saved here for offline use.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => window.location.reload()} className="btn-primary"><IconRefresh className="h-4 w-4" /> Try again</button>
              <Link href="/" className="btn-ghost">Go to match view</Link>
            </div>
          </section>
        ) : (
          <div className="space-y-4">
            <div className="surface px-4 py-3 text-[11px] text-ink/50">
              {cache?.savedAt && <p>Saved on this device: <span className="font-medium text-ink/70">{formatDateTime(new Date(cache.savedAt).toISOString())}</span></p>}
              {match && (
                <p className="mt-1 font-medium text-ink/75">
                  {match.teamA.shortName} vs {match.teamB.shortName} - {match.venue || match.series}
                </p>
              )}
            </div>
            <ScorecardView innings={scorecard} />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => window.location.reload()} className="btn-primary"><IconRefresh className="h-4 w-4" /> Try again</button>
              <Link href="/" className="btn-ghost">Open match view</Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
