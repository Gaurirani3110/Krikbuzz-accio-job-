'use client';

import { motion } from 'framer-motion';
import type { LeaderboardRow } from '@/lib/types';
import { cx, initials } from '@/lib/format';
import PlayerAvatar from '@/components/PlayerAvatar';

interface Props {
  rows: LeaderboardRow[];
  highlightUserId?: string | null;
  limit?: number;
}

export default function LeaderboardView({ rows, highlightUserId, limit }: Props) {
  const list = typeof limit === 'number' ? rows.slice(0, limit) : rows;
  if (!list.length) {
    return (
      <div className="rounded-xl border border-ink/[0.07] bg-[#fafcfb] p-5 text-center">
        <p className="text-[13px] font-medium text-ink/70">No scores yet</p>
        <p className="mt-1 text-[12px] leading-relaxed text-ink/45">Predictions are scored at the end of each over. Exact bucket: 10 points. Adjacent bucket: 3.</p>
      </div>
    );
  }

  return (
    <ol className="space-y-2" aria-label="Prediction leaderboard">
      {list.map((row, i) => {
        const me = Boolean(highlightUserId && row.userId === highlightUserId);
        return (
          <motion.li
            key={row.userId}
            layout
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: Math.min(i * 0.02, 0.12) }}
            className={cx(
              'flex items-center gap-3 rounded-xl border px-3 py-2.5',
              me ? 'border-turf/25 bg-[#f2f8f5]' : 'border-ink/[0.07] bg-white'
            )}
          >
            <span className="number-tab flex w-6 shrink-0 justify-center text-[12px] font-semibold text-ink/45">{row.rank}</span>
            <PlayerAvatar name={row.name} size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-ink/85">
                {row.name}{me && <span className="ml-1.5 rounded-full bg-white px-1.5 py-0.5 text-[9px] font-semibold text-turf ring-1 ring-turf/15">You</span>}
              </p>
              <p className="number-tab mt-0.5 text-[10px] text-ink/40">
                {row.exact} exact · {row.adjacent} close · {row.accuracy}% accuracy
              </p>
            </div>
            <div className="text-right">
              <p className="number-tab text-[17px] font-semibold leading-none tracking-tight text-ink">{row.points}</p>
              <p className="mt-0.5 text-[9px] font-medium text-ink/35">pts</p>
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
