import { cx } from '@/lib/format';

export default function Brand({ small = false, className }: { small?: boolean; className?: string }) {
  return (
    <span className={cx('inline-flex items-baseline gap-1.5', className)} aria-label="Krikbuzz Live">
      <span className={cx('font-semibold tracking-[-0.03em] text-ink', small ? 'text-[15px]' : 'text-[20px]')}>
        Krikbuzz
      </span>
      {!small && <span className="text-[11px] font-medium tracking-[0.02em] text-turf">Live</span>}
    </span>
  );
}
