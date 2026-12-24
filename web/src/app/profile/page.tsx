'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Brand from '@/components/Brand';
import { useKrikStore } from '@/store/useKrikStore';
import { useUiStore } from '@/store/useUiStore';
import { enablePush, disablePush, pushSupported } from '@/lib/push';
import { cx, initials } from '@/lib/format';
import { IconBell, IconInstall, IconInfo, IconRefresh, IconBolt, IconSettings, IconTrophy, IconClose, IconCheck } from '@/components/icons';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function ToggleRow({ title, description, checked, onChange }: { title: string; description: string; checked: boolean; onChange: (next: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-3 border-t border-ink/[0.07] py-3.5 first:border-t-0 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-ink/80">{title}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-ink/45">{description}</p>
      </div>
      <button type="button" role="switch" aria-checked={checked} aria-label={title} onClick={() => onChange(!checked)}
        className={cx('relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors', checked ? 'border-turf bg-turf' : 'border-ink/15 bg-ink/[0.06]')}>
        <span className={cx('absolute top-0.5 h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </button>
    </div>
  );
}

export default function ProfilePage() {
  const user = useKrikStore(s => s.user);
  const token = useKrikStore(s => s.token);
  const authReady = useKrikStore(s => s.authReady);
  const authLoading = useKrikStore(s => s.authLoading);
  const leaderboard = useKrikStore(s => s.leaderboard);
  const prefs = useKrikStore(s => s.prefs);
  const setPref = useKrikStore(s => s.setPref);
  const logout = useKrikStore(s => s.logout);
  const joinDemo = useKrikStore(s => s.joinDemo);
  const loginAdminDemo = useKrikStore(s => s.loginAdminDemo);
  const simulate = useKrikStore(s => s.simulate);
  const resetDemo = useKrikStore(s => s.resetDemo);
  const pushStatus = useKrikStore(s => s.pushStatus);
  const pushEnabled = useKrikStore(s => s.pushEnabled);
  const setPushEnabled = useKrikStore(s => s.setPushEnabled);
  const openAuth = useUiStore(s => s.openAuth);
  const openHowItWorks = useUiStore(s => s.openHowItWorks);

  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installMessage, setInstallMessage] = useState('');
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMessage, setPushMessage] = useState('');
  const [adminBusy, setAdminBusy] = useState('');
  const [adminMessage, setAdminMessage] = useState('');
  const [adminError, setAdminError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    function onInstallPrompt(e: Event) {
      e.preventDefault();
      setInstallPrompt(e as InstallPromptEvent);
    }
    window.addEventListener('beforeinstallprompt', onInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onInstallPrompt);
  }, []);

  const myRow = user ? leaderboard.find(r => r.userId === user.id) : null;
  const isAdmin = user?.role === 'admin' && Boolean(token);
  const isGuest = Boolean(user?.email?.endsWith('@demo.krikbuzz.local'));
  const supportedPush = typeof window !== 'undefined' ? pushSupported() : false;

  async function handleInstall() {
    setInstallMessage('');
    if (!installPrompt) {
      setInstallMessage('To install, open your browser menu and choose "Add to Home Screen" or "Install app".');
      return;
    }
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallMessage(choice.outcome === 'accepted' ? 'Krikbuzz Live was added to your device.' : 'Install was dismissed. You can install any time from the browser menu.');
      setInstallPrompt(null);
    } catch {
      setInstallMessage('Install prompt is not available right now. Use the browser menu to add the app.');
    }
  }

  async function togglePush() {
    setPushMessage('');
    if (!token) {
      openAuth('Sign in to turn on wicket alerts.');
      return;
    }
    setPushBusy(true);
    try {
      if (pushEnabled) {
        await disablePush(token);
        setPushEnabled(false);
        setPushMessage('Wicket alerts are off for this device.');
      } else {
        await enablePush(token, pushStatus.publicKey || '');
        setPushEnabled(true);
        setPushMessage('Wicket alerts are on. You will get a push when a wicket falls.');
      }
    } catch (e) {
      setPushMessage((e as Error).message || 'Could not change wicket alerts.');
    } finally {
      setPushBusy(false);
    }
  }

  async function adminLogin() {
    setAdminError(''); setAdminMessage(''); setAdminBusy('login');
    try {
      await loginAdminDemo();
      setAdminMessage('Admin demo login ready.');
    } catch (e) {
      setAdminError((e as Error).message || 'Admin demo login failed.');
    } finally { setAdminBusy(''); }
  }

  async function doSimulate() {
    setAdminError(''); setAdminMessage(''); setAdminBusy('sim');
    try {
      await simulate();
      setAdminMessage('One extra ball generated.');
    } catch (e) {
      setAdminError((e as Error).message || 'Could not simulate a ball.');
    } finally { setAdminBusy(''); }
  }

  async function doReset() {
    setAdminError(''); setAdminMessage(''); setAdminBusy('reset');
    try {
      await resetDemo();
      setConfirmReset(false);
      setAdminMessage('Demo reset complete. The match restarted and ball numbers continue increasing.');
    } catch (e) {
      setAdminError((e as Error).message || 'Could not reset the demo match.');
    } finally { setAdminBusy(''); }
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[1240px] px-4 pb-28 pt-4 md:px-6 md:pb-10 md:pt-5 xl:px-8">
      <header className="mb-6 flex items-center justify-between gap-3">
        <div className="md:hidden"><Brand /></div>
        <div className="hidden md:block">
          <p className="text-[10px] font-medium text-ink/40">Your corner</p>
          <h1 className="mt-0.5 text-[22px] font-semibold tracking-[-0.03em] text-ink">Profile</h1>
        </div>
        <button type="button" onClick={openHowItWorks} className="btn-ghost !px-3 !py-1.5 !text-[11px]">
          <IconInfo className="h-3.5 w-3.5" /> How it works
        </button>
      </header>

      <div className="mx-auto grid max-w-4xl gap-4 xl:grid-cols-2 xl:items-start">
        {!authReady ? (
          <div className="surface-flat p-5 xl:col-span-2" role="status" aria-label="Checking session">
            <div className="skeleton h-14 rounded-2xl" />
          </div>
        ) : user ? (
          <section aria-label="Account" className="surface p-5 xl:col-span-2">
            <div className="flex items-center gap-3.5">
              <span className={cx('flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold text-white', isAdmin ? 'bg-iron' : 'bg-turf')}>
                {initials(user.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[17px] font-semibold tracking-[-0.02em] text-ink">{user.name}</p>
                <p className="truncate text-[11px] text-ink/45">{user.email}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <span className={cx('chip', isAdmin ? 'bg-[#fbf0ed] text-iron' : 'bg-[#eef6f1] text-turf')}>{isAdmin ? 'Admin' : 'Fan'}</span>
                  {isGuest && <span className="chip bg-[#fff5d6] text-ink/65">Guest fan</span>}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="number-tab text-[26px] font-semibold leading-none tracking-tight text-ink">{myRow ? myRow.points : 0}</p>
                <p className="mt-1 text-[10px] font-medium text-ink/40">points</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {isGuest && (
                <button
                  type="button"
                  onClick={() => void joinDemo()}
                  disabled={authLoading}
                  title="Creates a fresh guest fan each click. Useful for testing predictions more than once."
                  className="btn-primary !py-2 !text-[11px]"
                >
  {authLoading ? 'Creating...' : 'New demo fan'}
                </button>
              )}
              <Link href="/leaderboard" className="btn-ghost !py-2 !text-[11px]"><IconTrophy className="h-3.5 w-3.5" /> Leaderboard</Link>
              <button type="button" onClick={logout} className="btn-ghost !py-2 !text-[11px]">Log out</button>
            </div>
            {isGuest && (
              <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-ink/35">
                <IconInfo className="mt-0.5 h-3 w-3 shrink-0" /> "Use demo fan" / "New demo guest" makes a fresh guest fan each click. Guests can predict, chat and rank, but never admin.
              </p>
            )}
          </section>
        ) : (
          <section aria-label="Join" className="surface p-5 xl:col-span-2">
            <p className="text-[17px] font-semibold tracking-[-0.02em] text-ink">Sign in</p>
            <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-ink/50">
              You can follow the live score and read chat without an account. Sign in to predict, chat, and appear on the leaderboard.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openAuth()}
                title="Creates a fresh guest fan. No password needed."
                className="btn-primary !py-2 !text-[11px]"
              >
Use demo fan
              </button>
              <button type="button" onClick={() => openAuth()} className="btn-ghost !py-2 !text-[11px]">Log in / Sign up</button>
            </div>
            <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-ink/35">
              <IconInfo className="mt-0.5 h-3 w-3 shrink-0" /> Each "Use demo fan" click creates a new guest fan so predictions never clash.
            </p>
          </section>
        )}

        <section aria-labelledby="hub-settings-title" className="surface p-5">
          <h2 id="hub-settings-title" className="mb-4 flex items-center gap-2 text-[14px] font-semibold tracking-[-0.02em] text-ink">
            <IconSettings className="h-4 w-4 text-turf" /> Hub settings
          </h2>
          <div>
            <ToggleRow
              title="Show fan chat"
              description="Shows the fan chat link on the match view and the chat page."
              checked={prefs.chatEnabled}
              onChange={(v) => setPref('chatEnabled', v)}
            />
            <ToggleRow
              title="Show match Q&A and notes"
              description="Shows Match Q&A, ball notes, and innings summaries on the match view."
              checked={prefs.aiEnabled}
              onChange={(v) => setPref('aiEnabled', v)}
            />
            <ToggleRow
              title="Reduce motion"
              description="Stops the ball travel animation and soft transitions. Ball outcomes still appear."
              checked={prefs.reduceMotion}
              onChange={(v) => setPref('reduceMotion', v)}
            />
            <ToggleRow
              title="Read answers aloud"
              description="Uses your browser voice to read Match Q&A answers when they arrive."
              checked={prefs.readAloud}
              onChange={(v) => setPref('readAloud', v)}
            />
          </div>
        </section>

        <section aria-labelledby="app-settings-title" className="surface p-5">
          <h2 id="app-settings-title" className="mb-4 flex items-center gap-2 text-[14px] font-semibold tracking-[-0.02em] text-ink">
            <IconInstall className="h-4 w-4 text-turf" /> App and alerts
          </h2>
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-[12.5px] font-medium text-ink/80">Offline scorecard (PWA)</p>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink/40">Install Krikbuzz Live. If you go offline, the last saved scorecard stays available.</p>
              </div>
              <button type="button" onClick={() => void handleInstall()} className="btn-ghost shrink-0 !px-3 !py-1.5 !text-[11px]">
                <IconInstall className="h-3.5 w-3.5" /> Install
              </button>
            </div>
            {installMessage && <p role="status" className="rounded-xl bg-[#f8fafc] px-3 py-2 text-[10.5px] leading-relaxed text-ink/55">{installMessage}</p>}

            <div className="flex items-start justify-between gap-3 border-t border-ink/[0.06] pt-4">
              <div>
                <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink/80"><IconBell className="h-3.5 w-3.5 text-ink/40" /> Wicket push alerts</p>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink/40">
                  {pushStatus.configured
                    ? 'Get a notification when a wicket falls. Works after you install or allow notifications.'
                    : 'Push keys are not set on the server yet. The app works without alerts.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void togglePush()}
                disabled={pushBusy || !pushStatus.configured || !supportedPush}
                className={cx('shrink-0 !px-3 !py-1.5 !text-[11px]', pushEnabled ? 'btn-ghost' : 'btn-primary')}
              >
                {pushBusy ? 'Working...' : pushEnabled ? 'Turn off' : 'Turn on'}
              </button>
            </div>
            {!supportedPush && <p className="text-[10px] text-ink/35">This browser does not support web push.</p>}
            {pushMessage && <p role="status" className="rounded-xl bg-[#f8fafc] px-3 py-2 text-[10.5px] leading-relaxed text-ink/55">{pushMessage}</p>}
          </div>
        </section>

        <section aria-labelledby="admin-title" className="surface p-5 xl:col-span-2">
          <h2 id="admin-title" className="mb-3 flex items-center gap-2 text-[14px] font-semibold tracking-[-0.02em] text-ink">
            <IconBolt className="h-4 w-4 text-turf" /> Admin demo tools
          </h2>
          {isAdmin ? (
            <div className="space-y-3">
              <p className="text-[11px] leading-relaxed text-ink/45">Signed in as admin. The server enforces the admin role for simulate and reset.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void doSimulate()} disabled={Boolean(adminBusy)} className="btn-primary !py-2 !text-[11px]">
                  <IconBolt className="h-3.5 w-3.5" /> {adminBusy === 'sim' ? 'Simulating...' : 'Simulate next ball'}
                </button>
                {!confirmReset && (
                  <button type="button" onClick={() => { setConfirmReset(true); setAdminError(''); setAdminMessage(''); }} className="btn-ghost !py-2 !text-[11px]">
                    <IconRefresh className="h-3.5 w-3.5" /> Reset demo match
                  </button>
                )}
              </div>
              {confirmReset && (
                <div role="alertdialog" aria-label="Confirm demo reset" className="rounded-2xl bg-[#fbf0ed] p-4">
                  <p className="text-[11.5px] leading-relaxed text-ink/70">Reset clears the score, feed, chat, predictions and summaries. Ball numbers keep increasing. Continue?</p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => void doReset()} disabled={adminBusy === 'reset'} className="rounded-full bg-iron px-3.5 py-2 text-[11px] font-medium text-white">
                      {adminBusy === 'reset' ? 'Resetting...' : 'Yes, reset demo'}
                    </button>
                    <button type="button" onClick={() => setConfirmReset(false)} className="btn-ghost !py-1.5 !text-[11px]">Cancel</button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              <p className="text-[11px] leading-relaxed text-ink/45">Use the seeded admin demo login to test <strong className="font-medium text-ink/70">simulate</strong> and reset. Fans get HTTP 403 from the server.</p>
              <button type="button" onClick={() => void adminLogin()} disabled={Boolean(adminBusy)} className="btn-ghost mt-3 !py-2 !text-[11px]">
                {adminBusy === 'login' ? 'Signing in...' : 'Join as admin demo'}
              </button>
            </div>
          )}
          {adminMessage && <p role="status" className="mt-3 flex items-start gap-1.5 rounded-xl bg-[#eef6f1] px-3 py-2 text-[11px] text-turf"><IconCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {adminMessage}</p>}
          {adminError && <p role="alert" className="mt-3 flex items-start gap-1.5 rounded-xl bg-[#fbf0ed] px-3 py-2 text-[11px] text-iron"><IconClose className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {adminError}</p>}
        </section>

        <footer className="pt-1 text-center xl:col-span-2">
          <p className="text-[10px] leading-relaxed text-ink/35">
            Demo match id: <code className="rounded bg-ink/[0.05] px-1">demo</code> - one ball every 3s - loops forever
          </p>
          <Link href="/about" className="mt-2 inline-block text-[11px] font-medium text-turf hover:underline">About the demo &amp; credits</Link>
        </footer>
      </div>
    </main>
  );
}
