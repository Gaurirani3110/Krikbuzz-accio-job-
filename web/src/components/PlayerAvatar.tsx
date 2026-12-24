'use client';

import { useState } from 'react';
import { cx, initials } from '@/lib/format';
import { getPlayerImage } from '@/lib/playerImages';

export default function PlayerAvatar({ name, team, size = 36, className }: { name?: string | null; team?: string; size?: number; className?: string }) {
  const [broken, setBroken] = useState(false);
  const img = getPlayerImage(name);
  const label = initials(name || 'Player');
  const tone = team === 'IND'
    ? 'bg-[#edf5f1] text-turf ring-turf/10'
    : team === 'AUS'
      ? 'bg-[#fbf7ea] text-[#8a6a12] ring-[#d9c97a]/30'
      : 'bg-[#f3f6f5] text-ink/65 ring-ink/10';

  if (img && !broken) {
    return (
      <div className={cx('relative shrink-0 overflow-hidden rounded-full ring-1 ring-ink/10 bg-[#e9eeeb]', className)} style={{ width: size, height: size }} title={name || undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img.src} alt={name || 'Player'} loading="lazy" className="h-full w-full object-cover object-top" onError={() => setBroken(true)} />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cx('flex shrink-0 items-center justify-center rounded-full ring-1 font-semibold', tone, className)}
      style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.28)) }}
      title={name || undefined}
    >
      {label}
    </div>
  );
}
