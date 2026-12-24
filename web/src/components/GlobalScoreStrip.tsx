'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useKrikStore } from '@/store/useKrikStore';
import { cx } from '@/lib/format';

export default function GlobalScoreStrip() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const pathname = usePathname();
  const match = useKrikStore(s => s.match);
  const wsStatus = useKrikStore(s => s.wsStatus);
  const lastEvent = useKrikStore(s => s.lastBallEvent);

  if (!mounted || !match) return null;
  if (pathname === '/' || pathname === '/offline') return null;

  const bat = match.score?.[match.battingTeam] || { runs: 0, wickets: 0, overs: '0.0' };
  const live = wsStatus === 'live';
  const last = lastEvent?.ball;
  return (
    <div className="sticky top-0 z-30 border-b border-ink/[0.08] bg-[#f6f8f6]/95 backdrop-blur md:top-14 lg:top-0">
      <Link href="/" className="mx-auto flex w-full max-w-[1240px] items-center justify-between gap-3 px-4 py-2.5 md:px-6">
        <div className="min-w-0 flex items-center gap-2.5">
          <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold', live ? 'bg-[#eef5f1] text-turf' : 'bg-[#fbf7ea] text-[#7a6520]')}>
            <span className={cx('h-1.5 w-1.5 rounded-full', live ? 'bg-turf live-dot' : 'bg-[#c9a83a]')} />
            {live ? 'Live' : wsStatus === 'reconnecting' ? 'Reconnecting' : 'Live'}
          </span>
          <p className="truncate text-[12px] font-medium text-ink/80">
            <span className="font-semibold text-ink">{match.battingTeam}</span>{' '}
            <span className="number-tab">{bat.runs}/{bat.wickets}</span>
            <span className="text-ink/40"> ({bat.overs})</span>
            {match.target ? <span className="text-ink/40"> - target {match.target}</span> : null}
          </p>
        </div>
        <div className="hidden sm:block text-[11px] text-ink/45 truncate">
          {last ? `Last ball: ${last.over}.${last.ball} ${last.isWicket ? 'W' : last.totalRuns}` : `${match.teamA.shortName} v ${match.teamB.shortName}`}
        </div>
      </Link>
    </div>
  );
}
