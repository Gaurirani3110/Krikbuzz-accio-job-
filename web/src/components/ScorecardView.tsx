import type { ScorecardInnings } from '@/lib/types';
import { cx } from '@/lib/format';

export default function ScorecardView({ innings, live = false }: { innings: ScorecardInnings[]; live?: boolean }) {
  if (!innings.length) {
    return (
      <div className="surface p-8 text-center">
        <p className="text-[15px] font-semibold tracking-tight text-ink">No balls bowled yet</p>
        <p className="mt-1 text-[12px] text-ink/45">
          {live ? 'The full scorecard appears here after the first ball.' : 'This match has no stored ball data.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {innings.map((inn) => (
        <section key={inn.innings} className="surface overflow-hidden" aria-label={`${inn.battingTeam} innings scorecard`}>
          <div className="flex flex-wrap items-end justify-between gap-3 px-5 py-4">
            <div>
              <p className="text-[10px] font-medium text-ink/40">Innings {inn.innings} - {inn.battingTeam}</p>
              <p className="number-tab mt-1 text-[34px] font-semibold leading-none tracking-[-0.04em] text-ink">
                {inn.runs}<span className="text-ink/30">/{inn.wickets}</span>
              </p>
              <p className="number-tab mt-1.5 text-[11px] text-ink/45">{inn.overs} overs - RR {inn.runRate.toFixed(2)}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-medium text-ink/55">vs {inn.bowlingTeam}</p>
              <p className="mt-1 text-[10px] text-ink/35">Extras {inn.extras.total}</p>
            </div>
          </div>

          <div className="border-t border-ink/[0.06] px-4 pb-5 pt-4 sm:px-5">
            <h3 className="mb-2 text-[11px] font-semibold text-ink/55">Batting</h3>
            <div className="overflow-x-auto" data-no-swipe>
              <table className="w-full min-w-[320px] border-collapse text-left text-[12px]">
                <thead>
                  <tr className="border-b border-ink/[0.08] text-[10px] text-ink/40">
                    <th scope="col" className="py-2 pr-2 font-medium">Batter</th>
                    <th scope="col" className="px-1.5 py-2 text-right font-medium">R</th>
                    <th scope="col" className="px-1.5 py-2 text-right font-medium">B</th>
                    <th scope="col" className="px-1.5 py-2 text-right font-medium">4s</th>
                    <th scope="col" className="px-1.5 py-2 text-right font-medium">6s</th>
                    <th scope="col" className="py-2 pl-2 text-right font-medium">SR</th>
                  </tr>
                </thead>
                <tbody>
                  {inn.batters.map((b) => (
                    <tr key={b.name} className="border-t border-ink/[0.05]">
                      <td className="py-2.5 pr-2 align-top">
                        <span className={cx('text-[12px]', b.out ? 'text-ink/60' : 'font-medium text-ink')}>{b.name}</span>
                        <span className="block max-w-[140px] truncate text-[10px] text-ink/35 sm:max-w-[180px]">{b.dismissal}</span>
                      </td>
                      <td className="number-tab px-1.5 py-2.5 text-right font-semibold text-ink">{b.runs}</td>
                      <td className="number-tab px-1.5 py-2.5 text-right text-ink/55">{b.balls}</td>
                      <td className="number-tab px-1.5 py-2.5 text-right text-ink/55">{b.fours}</td>
                      <td className="number-tab px-1.5 py-2.5 text-right text-ink/55">{b.sixes}</td>
                      <td className="number-tab py-2.5 pl-2 text-right text-ink/55">{b.strikeRate.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="mb-2 mt-5 text-[11px] font-semibold text-ink/55">Bowling</h3>
            <div className="overflow-x-auto no-scrollbar" data-no-swipe>
              <table className="w-full min-w-[280px] border-collapse text-left text-[12px]">
                <thead>
                  <tr className="border-b border-ink/[0.08] text-[10px] text-ink/40">
                    <th scope="col" className="py-2 pr-2 font-medium">Bowler</th>
                    <th scope="col" className="px-1.5 py-2 text-right font-medium">O</th>
                    <th scope="col" className="px-1.5 py-2 text-right font-medium">R</th>
                    <th scope="col" className="px-1.5 py-2 text-right font-medium">W</th>
                    <th scope="col" className="py-2 pl-2 text-right font-medium">Econ</th>
                  </tr>
                </thead>
                <tbody>
                  {inn.bowlers.map((bw) => (
                    <tr key={bw.name} className="border-t border-ink/[0.05]">
                      <td className="py-2.5 pr-2 text-[12px] font-medium text-ink/80">{bw.name}</td>
                      <td className="number-tab px-1.5 py-2.5 text-right text-ink/55">{bw.overs}</td>
                      <td className="number-tab px-1.5 py-2.5 text-right text-ink/55">{bw.runs}</td>
                      <td className="number-tab px-1.5 py-2.5 text-right font-semibold text-turf">{bw.wickets}</td>
                      <td className="number-tab py-2.5 pl-2 text-right text-ink/55">{bw.economy.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 border-t border-ink/[0.06] pt-3 text-[11px] text-ink/45">
              Extras: {inn.extras.total} (wd {inn.extras.wides}, nb {inn.extras.noballs}, b {inn.extras.byes}, lb {inn.extras.legbyes})
            </div>
            {inn.fallOfWickets.length > 0 && (
              <p className="mt-2 text-[11px] leading-relaxed text-ink/40">
                <span className="font-medium text-ink/60">Fall of wickets: </span>
                {inn.fallOfWickets.map((f, i) => (
                  <span key={`${f.wickets}-${i}`}>
                    {i > 0 ? ' - ' : ''}{f.score}/{f.wickets} ({f.batter}, {f.over})
                  </span>
                ))}
              </p>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
