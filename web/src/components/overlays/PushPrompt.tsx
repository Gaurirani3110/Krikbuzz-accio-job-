'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useKrikStore } from '@/store/useKrikStore';
import { useUiStore } from '@/store/useUiStore';
import { enablePush } from '@/lib/push';
import { IconBell, IconClose } from '@/components/icons';

export default function PushPrompt() {
  const open = useUiStore(s => s.pushPromptOpen);
  const close = useUiStore(s => s.setPushPromptOpen);
  const dismiss = useKrikStore(s => s.dismissPushPrompt);
  const token = useKrikStore(s => s.token);
  const publicKey = useKrikStore(s => s.pushStatus.publicKey);
  const setPushEnabled = useKrikStore(s => s.setPushEnabled);
  const openAuth = useUiStore(s => s.openAuth);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function allow() {
    setError('');
    if (!token) {
      close(false);
      openAuth('Sign in to turn on wicket alerts on this device.');
      return;
    }
    if (!publicKey) {
      setError('Push keys are not configured on the server yet.');
      return;
    }
    setBusy(true);
    try {
      await enablePush(token, publicKey);
      setPushEnabled(true);
      close(false);
    } catch (e) {
      setError((e as Error).message || 'Could not turn on wicket alerts.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          key="push-prompt"
          role="region"
          aria-label="Wicket alerts"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-[calc(150px+env(safe-area-inset-bottom))] left-3 right-3 z-[55] mx-auto max-w-[480px] rounded-2xl border border-ink/[0.07] bg-white p-4 shadow-[0_12px_34px_rgba(33,39,56,0.12)] md:bottom-6 md:left-auto md:right-6 md:mx-0"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fff5d6] text-ink/70">
              <IconBell className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-ink">Get wicket alerts on this device?</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink/45">
                Turn on notifications to get an alert when a wicket falls.
              </p>
              {error && <p role="alert" className="mt-2 text-[11px] text-iron">{error}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => void allow()} disabled={busy} className="btn-primary !px-3.5 !py-2 !text-[11px]">
                  {busy ? 'Turning on...' : token ? 'Turn on alerts' : 'Sign in first'}
                </button>
                <button type="button" onClick={dismiss} className="btn-ghost !px-3.5 !py-2 !text-[11px]">Not now</button>
              </div>
            </div>
            <button type="button" onClick={dismiss} aria-label="Dismiss wicket alert prompt" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink/35 hover:bg-ink/[0.04] hover:text-ink/60">
              <IconClose className="h-3.5 w-3.5" />
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
