'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useKrikStore } from '@/store/useKrikStore';
import { useUiStore } from '@/store/useUiStore';
import { IconRefresh, IconClose } from '@/components/icons';

export default function ResetSnackbar() {
  const notice = useKrikStore(s => s.resetNotice);
  const hide = useKrikStore(s => s.hideResetNotice);
  const openHow = useUiStore(s => s.openHowItWorks);

  useEffect(() => {
    if (!notice.show) return;
    const timer = setTimeout(() => hide(), 9000);
    return () => clearTimeout(timer);
  }, [notice.show, notice.ts, hide]);

  if (!notice.show) return null;
  return (
    <motion.div
      key={`${notice.ts}`}
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="fixed left-1/2 top-[max(0.8rem,env(safe-area-inset-top))] z-[80] w-[calc(100%-2rem)] max-w-[500px] -translate-x-1/2"
    >
      <div className="flex items-start gap-3 rounded-2xl border border-ink/[0.07] bg-white p-3.5 shadow-[0_12px_34px_rgba(33,39,56,0.12)]">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#fff5d6] text-ink/70">
          <IconRefresh className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-medium leading-snug text-ink/80">Demo match reset. Score and feed were cleared. Ball numbers continue.</p>
          <button
            type="button"
            onClick={() => { hide(); openHow(); }}
            className="mt-1 text-[11px] font-medium text-turf hover:underline"
          >
            Why did it reset?
          </button>
        </div>
        <button type="button" onClick={hide} aria-label="Dismiss reset notice" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink/35 hover:bg-ink/[0.04] hover:text-ink/60">
          <IconClose className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.div>
  );
}
