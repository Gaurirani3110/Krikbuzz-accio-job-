'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { cx } from '@/lib/format';

export interface ImageCreditProps {
  source: string;
  author?: string;
  license?: string;
  href?: string;
  light?: boolean;
  className?: string;
}

export default function ImageCredit({
  source,
  author,
  license,
  href,
  light = false,
  className,
}: ImageCreditProps) {
  const [open, setOpen] = useState(false);
  const tipId = useId();

  return (
    <span
      className={cx('relative inline-flex shrink-0', className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label="Image source and licence"
        aria-describedby={open ? tipId : undefined}
        aria-expanded={open}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(v => !v); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className={cx(
          'flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-semibold leading-none transition',
          light
            ? 'border-white/60 bg-white/85 text-ink shadow-sm hover:bg-white'
            : 'border-ink/15 bg-white/90 text-ink shadow-sm hover:bg-white'
        )}
      >
        i
      </button>
      {open && (
        <span
          id={tipId}
          role="tooltip"
          className="absolute right-0 top-7 z-50 w-60 rounded-xl border border-ink/10 bg-white p-3 text-left text-[11px] leading-relaxed text-ink shadow-[0_10px_30px_rgba(33,39,56,0.14)]"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="block font-semibold">{source}</span>
          {author && <span className="mt-0.5 block text-ink/60">By {author}</span>}
          {license && <span className="mt-0.5 block text-ink/60">{license}</span>}
          {href && (
            <a
              href={href}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-1.5 inline-block font-semibold text-turf underline underline-offset-2"
            >
              View source
            </a>
          )}
          <Link href="/about#credits" onClick={(e) => e.stopPropagation()} className="mt-1.5 block font-semibold text-turf underline underline-offset-2">
            All credits
          </Link>
        </span>
      )}
    </span>
  );
}
