import Link from 'next/link';
import TeamFlag from '@/components/TeamFlag';
import ImageCredit from '@/components/ImageCredit';
import { IconArrowLeft } from '@/components/icons';

const TEAMS = [
  { code: 'IND', name: 'India' },
  { code: 'AUS', name: 'Australia' },
  { code: 'ENG', name: 'England' },
  { code: 'NZ', name: 'New Zealand' },
  { code: 'SA', name: 'South Africa' },
];

const CREDITS = [
  ['Matchday stadium photo', 'Shlok Shlok via Pexels', 'Pexels License, free to use. Not official team or league imagery.'],
  ['Cricket action/stadium photos', 'Pexels contributors (Shlok Shlok; others as listed in /public/photos)', 'Pexels License, free to use. Generic match atmosphere only.'],
  ['Player profile photos (where shown)', 'Wikimedia Commons (per-file licenses: GODL-India / CC BY / CC BY-SA)', 'Used only where the file is confidently mapped to the named player; otherwise initials are shown.'],
  ['National flags (India, Australia, England, New Zealand, South Africa)', 'Flagcdn.com PNG flag images', 'Public-domain flag designs. Raster PNG files, not vector drawings.'],
  ['Team and player names', 'Match simulator labels only', 'No affiliation, sponsorship, or endorsement is claimed.'],
  ['Font', 'Inter, loaded from Google Fonts', 'SIL Open Font License 1.1.'],
  ['Interface icons', 'Inline SVG icon set in this project', 'Simple navigation and status icons.'],
  ['Match data and demo squads', 'Simulated by the backend every 3 seconds', 'Demo data only. Not official match data.'],
  ['Match Q&A answers', 'Rule-based answers from stored match data; optional Gemini when configured', 'Answers use stored match data only. Raw HTML is blocked; Markdown is rendered safely.'],
];

export default function AboutPage() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-[1240px] px-4 pb-16 pt-4 md:px-6 md:pt-5 xl:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-ink/45">Krikbuzz Live</p>
            <h1 className="mt-1 text-[30px] font-semibold tracking-[-0.035em] text-ink">About</h1>
          </div>
          <Link href="/" className="btn-ghost !px-3 !py-2 !text-[11px]"><IconArrowLeft className="h-4 w-4" /> Match view</Link>
        </header>

        <div className="max-w-2xl">
          <p className="text-[10px] font-medium text-ink/40">About the demo - Credits</p>
          <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.035em] text-ink">About Krikbuzz Live</h1>
          <p className="mt-2.5 text-[13px] leading-relaxed text-ink/50">
            A live cricket match centre. Every ball is stored once and shared with every fan in order. Fans can predict the next over, chat, follow the scorecard and ask questions grounded in stored match data.
          </p>
        </div>

        <section id="demo" className="surface mt-7 scroll-mt-24 p-5 md:p-6">
          <p className="text-[10px] font-medium text-ink/40">How the demo works</p>
          <h2 className="mt-1.5 text-[21px] font-semibold tracking-[-0.025em] text-ink">One match. One ball every 3 seconds.</h2>
          <blockquote className="mt-3.5 rounded-2xl bg-[#f8fafc] p-4 text-[12.5px] leading-relaxed text-ink/65">
            "A ball simulator (you build it) that drives an always-live demo match with id <strong className="font-semibold text-ink">demo</strong>, at least one ball every 3 seconds, looping forever."
            <span className="mt-2 block text-[10px] text-ink/35">Krikbuzz Live problem statement</span>
          </blockquote>
          <ul className="mt-4 grid gap-3 text-[12px] leading-relaxed text-ink/55 md:grid-cols-2">
            <li className="rounded-2xl bg-[#f8fafc] p-4">
              <strong className="font-semibold text-ink">Always live.</strong> One ball lands every 3 seconds. There are no breaks or stopped clocks. After the second innings the same match restarts in place.
            </li>
            <li className="rounded-2xl bg-[#f8fafc] p-4">
              <strong className="font-semibold text-ink">Sequence numbers never go back.</strong> Reset clears score, chat, predictions, and summaries. The sequence number keeps increasing so reconnecting fans do not miss or repeat a ball.
            </li>
            <li className="rounded-2xl bg-[#f8fafc] p-4">
              <strong className="font-semibold text-ink">Demo sign-in.</strong> Each click creates a fresh guest fan. This avoids prediction clashes when many people test the same live link.
            </li>
            <li className="rounded-2xl bg-[#f8fafc] p-4">
              <strong className="font-semibold text-ink">Predictions.</strong> Choose 0-5, 6-10, or 11+ runs for the next over. Exact bucket = 10 points. Next bucket = 3 points. One pick per fan per over.
            </li>
          </ul>
        </section>

        <section id="credits" className="mt-8 scroll-mt-24">
          <p className="text-[10px] font-medium text-ink/40">Attributions</p>
          <h2 className="mt-1.5 text-[21px] font-semibold tracking-[-0.025em] text-ink">Credits &amp; licences</h2>

          <div className="surface mt-4 overflow-hidden">
            <div className="overflow-x-auto" data-no-swipe>
              <table className="w-full min-w-[620px] border-collapse text-left text-[12px]">
                <thead>
                  <tr className="border-b border-ink/[0.07] text-[10px] font-medium text-ink/40">
                    <th scope="col" className="px-4 py-3 font-medium">Item</th>
                    <th scope="col" className="px-4 py-3 font-medium">Source</th>
                    <th scope="col" className="px-4 py-3 font-medium">Licence / note</th>
                  </tr>
                </thead>
                <tbody>
                  {CREDITS.map(([item, source, note]) => (
                    <tr key={item} className="border-b border-ink/[0.055] last:border-b-0">
                      <td className="px-4 py-3 font-medium text-ink/80">{item}</td>
                      <td className="px-4 py-3 leading-relaxed text-ink/55">{source}</td>
                      <td className="px-4 py-3 leading-relaxed text-ink/55">{note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="surface mt-4 flex flex-wrap items-center gap-4 p-4">
            <div className="w-full max-w-[230px]">
              <div className="relative overflow-hidden rounded-2xl bg-[#eef2f7]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/photos/stadium-night.jpg"
                  alt="A packed cricket stadium under floodlights at night"
                  loading="lazy"
                  className="block aspect-[16/9] w-full object-cover"
                />
                <ImageCredit
                  light
                  source="Night cricket match at Narendra Modi Stadium"
                  author="Shlok Shlok"
                  license="Pexels License, free to use"
                  href="https://www.pexels.com/photo/night-cricket-match-at-narendra-modi-stadium-36230651/"
                  className="absolute right-2.5 top-2.5 z-20"
                />
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-ink/35">Matchday photo: Shlok Shlok via Pexels.</p>
            </div>
            <div className="min-w-[220px] flex-1">
              <p className="text-[10px] font-medium text-ink/40">Team flags</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                {TEAMS.map(t => (
                  <span key={t.code} className="flex items-center gap-1.5 text-[10px] font-medium text-ink/50">
                    <span className="w-7 overflow-hidden rounded-[2px] ring-1 ring-ink/10"><TeamFlag team={t.code} alt={`Flag of ${t.name}`} className="w-full" /></span>
                    {t.code}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-ink/35">
                Flag PNGs come from Flagcdn and show public-domain national flag designs.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ['/photos/batting-action.jpg','Batting action (Pexels)'],
                  ['/photos/batter-focus.jpg','Batter (Pexels)'],
                  ['/photos/bowling-action.jpg','Bowling action (Pexels)'],
                  ['/photos/match-action.jpg','Match action (Pexels)'],
                ].map(([src,label]) => (
                  <figure key={src} className="overflow-hidden rounded-lg border border-ink/[0.07] bg-[#f7f9f8]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={label} className="h-20 w-full object-cover" loading="lazy" />
                    <figcaption className="px-2 py-1.5 text-[9px] leading-snug text-ink/45">{label}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-2xl bg-white p-5 text-[12px] leading-relaxed text-ink/55">
            <p className="font-semibold text-ink/75">No affiliation</p>
            <p className="mt-1.5">
              Krikbuzz Live is an independent hackathon project. It is not affiliated with, sponsored by or endorsed by BCCI, Cricket Australia, the ECB, New Zealand Cricket, Cricket South Africa, the ICC, any league, any team or any player. No official logos, licensed jerseys or player likenesses are used. The photo shows a generic cricket match atmosphere.
            </p>
          </div>
        </section>

        <section className="mt-8">
          <p className="text-[10px] font-medium text-ink/40">How the app is built</p>
          <h2 className="mt-1.5 text-[21px] font-semibold tracking-[-0.025em] text-ink">Technical notes</h2>
          <div className="mt-3 grid gap-3 text-[12px] leading-relaxed text-ink/55 md:grid-cols-2">
            <p className="surface p-4">
              <strong className="font-semibold text-ink">Live data.</strong> Next.js serves the interface. Express stores every ball, sends it over WebSocket, and keeps the demo match running. REST endpoints handle reads and writes.
            </p>
            <p className="surface p-4">
              <strong className="font-semibold text-ink">Match Q&amp;A and notes.</strong> Answers and ball notes are based on stored match data. A local rules path is always available; Gemini is optional when configured on the server.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
