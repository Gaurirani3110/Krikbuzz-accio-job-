'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Brand from '@/components/Brand';
import { IconLive, IconCalendar, IconTrophy, IconUsers, IconUser, IconInfo } from '@/components/icons';
import { useKrikStore } from '@/store/useKrikStore';
import { cx } from '@/lib/format';

const TABS = [
  { href: '/', label: 'Live', icon: IconLive },
  { href: '/matches', label: 'Matches', icon: IconCalendar },
  { href: '/leaderboard', label: 'Board', icon: IconTrophy },
  { href: '/fan-zone', label: 'Fan Zone', icon: IconUsers },
  { href: '/profile', label: 'Profile', icon: IconUser },
];

export default function BottomNav() {
  const pathname = usePathname();
  const chatCount = useKrikStore(s => s.chat.length);
  const prefs = useKrikStore(s => s.prefs);

  if (pathname === '/login' || pathname === '/signup' || pathname === '/offline' || pathname === '/join') return null;

  return (
    <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-40 overflow-x-hidden border-t border-ink/10 bg-white/96 px-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1 backdrop-blur md:sticky md:top-0 md:z-30 md:flex md:h-14 md:items-center md:justify-between md:gap-4 md:overflow-visible md:border-b md:border-t-0 md:px-6 md:py-0 lg:fixed lg:inset-y-0 lg:left-0 lg:right-auto lg:h-auto lg:w-[220px] lg:flex-col lg:items-stretch lg:justify-start lg:border-b-0 lg:border-r lg:px-4 lg:py-5">
      <div className="hidden md:block">
        <Link href="/" aria-label="Krikbuzz Live home" className="inline-flex"><Brand /></Link>
        <p className="mt-3 hidden border-t border-ink/10 pt-3 text-[12px] leading-relaxed text-ink/50 lg:block">
          Live scores, predictions, chat, and match Q&amp;A.
        </p>
      </div>

      <div className="grid grid-cols-5 gap-0.5 md:flex md:flex-1 md:items-center md:justify-end md:gap-1 lg:mt-6 lg:flex-none lg:flex-col lg:items-stretch lg:justify-start">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cx(
                'relative flex min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 py-1.5 text-[10px] font-medium transition-colors md:min-h-0 md:flex-none md:flex-row md:gap-1.5 md:px-3 md:py-2 md:text-[12px] lg:flex-none lg:justify-start lg:gap-2.5 lg:px-3 lg:py-2.5 lg:text-[13px]',
                active ? 'bg-turf/[0.08] text-turf' : 'text-ink/55 hover:bg-ink/[0.03] hover:text-ink'
              )}
            >
              <span className="relative flex items-center">
                <Icon className="h-[18px] w-[18px]" />
                {href === '/fan-zone' && chatCount > 0 && prefs.chatEnabled && !active && (
                  <span className="absolute -right-1 -top-0.5 h-1.5 w-1.5 rounded-full bg-iron" aria-hidden="true" />
                )}
              </span>
              <span className="w-full truncate px-0.5 text-center leading-none">{label}</span>
            </Link>
          );
        })}
      </div>

      <div className="hidden md:block lg:mt-auto lg:border-t lg:border-ink/10 lg:pt-3">
        <Link
          href="/about"
          className={cx(
            'inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 py-2 text-[12px] font-medium transition-colors lg:w-full',
            pathname === '/about' ? 'bg-turf/[0.08] text-turf' : 'text-ink/50 hover:bg-ink/[0.03] hover:text-ink'
          )}
        >
          <IconInfo className="h-4 w-4" /> About
        </Link>
      </div>
    </nav>
  );
}
