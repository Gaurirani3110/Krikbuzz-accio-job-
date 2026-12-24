import { cx } from '@/lib/format';

const FLAGS: Record<string, string> = {
  IND: '/teams/flag-in.png',
  AUS: '/teams/flag-aus.png',
  ENG: '/teams/flag-eng.png',
  NZ: '/teams/flag-nz.png',
  SA: '/teams/flag-sa.png',
};

export function flagFor(shortName?: string | null) {
  return FLAGS[(shortName || '').toUpperCase()] || '/teams/flag-in.png';
}

export default function TeamFlag({
  team,
  className,
  alt,
}: {
  team: string;
  className?: string;
  alt?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={flagFor(team)}
      alt={alt || `Flag of ${team}`}
      title={`Flag of ${team}`}
      loading="lazy"
      className={cx('block h-auto aspect-[3/2] object-cover', className)}
    />
  );
}
