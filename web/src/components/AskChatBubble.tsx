'use client';

import { useEffect, useState } from 'react';
import AskPanel from '@/components/AskPanel';
import { IconChat, IconClose } from '@/components/icons';
import { useKrikStore } from '@/store/useKrikStore';
import { cx } from '@/lib/format';

export default function AskChatBubble() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const enabled = useKrikStore(s => s.prefs.aiEnabled);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted || !enabled) return null;

  return (
    <div className="fixed bottom-[84px] right-4 z-40 md:bottom-6 md:right-6">
      {open && (
        <div className="mb-3 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-[0_10px_30px_rgba(0,0,0,0.10)]">
          <div className="flex items-center justify-between border-b border-ink/[0.07] px-4 py-3">
            <div>
              <p className="text-[11px] font-medium text-ink/45">Match Q&A</p>
              <p className="text-[13px] font-semibold text-ink">Ask about this match</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close match Q&A" className="flex h-8 w-8 items-center justify-center rounded-lg text-ink/45 hover:bg-ink/[0.04] hover:text-ink">
              <IconClose className="h-4 w-4" />
            </button>
          </div>
          <div className="max-h-[70vh] overflow-y-auto p-3">
            <AskPanel />
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-label={open ? 'Close match Q&A' : 'Open match Q&A'}
        aria-expanded={open}
        className={cx('ml-auto flex h-12 w-12 items-center justify-center rounded-full border shadow-sm transition', open ? 'border-ink/10 bg-white text-ink' : 'border-turf bg-turf text-white hover:bg-[#18553b]')}
      >
        {open ? <IconClose className="h-5 w-5" /> : <IconChat className="h-5 w-5" />}
      </button>
    </div>
  );
}
