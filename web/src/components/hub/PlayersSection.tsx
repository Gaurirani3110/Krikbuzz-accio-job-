'use client';

import { useKrikStore } from '@/store/useKrikStore';
import { initials } from '@/lib/format';
import PlayerAvatar from '@/components/PlayerAvatar';

export default function PlayersSection() {
  const match = useKrikStore(s => s.match);
  const balls = useKrikStore(s => s.balls);
  if (!match) return null;

  const innBalls = balls.filter(b => b.innings === match.innings);
  const runsFor = (name?: string | null) => {
    if (!name) return { runs: 0, balls: 0 };
    return innBalls.filter(b => b.striker === name).reduce((acc, b) => ({
      runs: acc.runs + (b.runsOffBat || 0),
      balls: acc.balls + (b.extraType === 'wide' ? 0 : 1),
    }), { runs: 0, balls: 0 });
  };
  const striker = match.striker || 'Striker';
  const nonStriker = match.nonStriker || 'Non-striker';
  const sStats = runsFor(match.striker);
  const nsStats = runsFor(match.nonStriker);

  const persons = [
    { role: 'On strike', name: striker, meta: `${sStats.runs} (${sStats.balls})`, team: match.battingTeam },
    { role: 'Non-striker', name: nonStriker, meta: `${nsStats.runs} (${nsStats.balls})`, team: match.battingTeam },
    { role: 'Bowling', name: match.bowler || 'Bowler', meta: match.bowlingTeam, team: match.bowlingTeam },
  ];

  return (
    <section aria-labelledby="players-title" className="surface p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="players-title" className="text-[14px] font-semibold tracking-[-0.01em] text-ink">On the field</h2>
        <span className="text-[11px] text-ink/40">Innings {match.innings}</span>
      </div>
      <ul className="grid gap-3 sm:grid-cols-3">
        {persons.map((p) => (
          <li key={p.role} className="flex items-center gap-3 rounded-xl border border-ink/[0.07] bg-[#fafcfb] p-3">
            <PlayerAvatar name={p.name} team={p.team} size={44} className="rounded-xl" />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-medium uppercase tracking-[0.03em] text-ink/40">{p.role}</p>
              <p className="mt-0.5 truncate text-[13px] font-medium text-ink/85">{p.name}</p>
              <p className="mt-0.5 text-[11px] text-ink/45 number-tab">{p.meta}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[10px] text-ink/35">Player photos (where shown) are licensed Wikimedia Commons images mapped to the named player. Others show initials.</p>
    </section>
  );
}
