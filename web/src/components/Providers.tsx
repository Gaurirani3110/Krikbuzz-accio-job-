'use client';

import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { useKrikStore } from '@/store/useKrikStore';
import BottomNav from '@/components/BottomNav';
import OverlayHost from '@/components/overlays/OverlayHost';
import GlobalScoreStrip from '@/components/GlobalScoreStrip';
import AskChatBubble from '@/components/AskChatBubble';
import { syncPush } from '@/lib/push';

export default function Providers({ children }: { children: React.ReactNode }) {
  const initPrefs = useKrikStore(s => s.initPrefs);
  const initAuth = useKrikStore(s => s.initAuth);
  const fetchPushStatus = useKrikStore(s => s.fetchPushStatus);
  const startLive = useKrikStore(s => s.startLive);
  const stopLive = useKrikStore(s => s.stopLive);
  const setOffline = useKrikStore(s => s.setOffline);
  const authReady = useKrikStore(s => s.authReady);
  const token = useKrikStore(s => s.token);
  const publicKey = useKrikStore(s => s.pushStatus.publicKey);

  useEffect(() => {
    initPrefs();
    void initAuth();
    void fetchPushStatus();
    startLive('demo');
    return () => stopLive();
  }, [initPrefs, initAuth, fetchPushStatus, startLive, stopLive]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Register in dev too so Web Push can be tested on localhost.
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => { /* optional */ });
    }
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    setOffline(!navigator.onLine);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [setOffline]);

  useEffect(() => {
    if (authReady && publicKey) void syncPush(token, publicKey);
  }, [authReady, token, publicKey]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh w-full bg-[#f6f8f6] text-ink">
        <BottomNav />
        <div className="min-h-dvh w-full lg:pl-[220px]">
          <GlobalScoreStrip />
          {children}
        </div>
        {/* AskChatBubble mounted client-side to avoid hydration mismatch */}
        <AskChatBubble />
        <OverlayHost />
      </div>
    </MotionConfig>
  );
}
