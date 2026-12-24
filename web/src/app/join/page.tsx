'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useKrikStore } from '@/store/useKrikStore';
import { IconArrowLeft } from '@/components/icons';

export default function JoinPage() {
  const router = useRouter();
  const user = useKrikStore(s => s.user);
  const login = useKrikStore(s => s.login);
  const signup = useKrikStore(s => s.signup);
  const joinDemo = useKrikStore(s => s.joinDemo);
  const loginAdminDemo = useKrikStore(s => s.loginAdminDemo);
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { if (user) router.replace('/profile'); }, [user, router]);

  async function handleDemo() {
    setError(''); setBusy('demo');
    try { await joinDemo(); router.push('/'); }
    catch (e) { setError((e as Error).message || 'Could not sign in as demo fan.'); }
    finally { setBusy(''); }
  }
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setBusy('form');
    try {
      if (mode === 'login') await login(email.trim(), password);
      else await signup(name.trim(), email.trim(), password);
      router.push('/');
    } catch (err) { setError((err as Error).message || 'Something went wrong.'); }
    finally { setBusy(''); }
  }
  async function handleAdmin() {
    setError(''); setBusy('admin');
    try { await loginAdminDemo(); router.push('/profile'); }
    catch (e) { setError((e as Error).message || 'Could not sign in as admin demo.'); }
    finally { setBusy(''); }
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[1240px] px-4 pb-16 pt-5 md:px-6 md:pt-8">
      <div className="mx-auto max-w-lg">
        <Link href="/" className="inline-flex items-center gap-2 text-[12px] font-medium text-ink/55 hover:text-ink"><IconArrowLeft className="h-4 w-4" /> Back to match</Link>
        <div className="mt-6 surface p-5 sm:p-6">
          <p className="text-[11px] font-medium text-ink/45">Account</p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-[-0.03em] text-ink">Sign in</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-ink/55">Follow the live score for free. Sign in to predict the next over, chat, and join the leaderboard.</p>

          <div className="mt-5 rounded-xl border border-ink/[0.08] bg-[#fafcfb] p-4">
            <p className="text-[13px] font-semibold text-ink">Demo fan access</p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-ink/55">Demo sign-in creates a fresh guest fan with no password. Each guest can make one prediction per over, send chat messages, and appear on the leaderboard.</p>
            <button type="button" onClick={handleDemo} disabled={busy !== ''} className="btn-primary mt-3 w-full !py-3">{busy === 'demo' ? 'Creating guest fan...' : 'Continue as demo fan'}</button>
          </div>

          <div className="my-5 flex items-center gap-3"><span className="h-px flex-1 bg-ink/[0.08]" /><span className="text-[10px] font-medium text-ink/35">or use an account</span><span className="h-px flex-1 bg-ink/[0.08]" /></div>

          <div className="mb-4 flex rounded-lg border border-ink/10 bg-[#f7f9f8] p-1">
            <button type="button" onClick={() => setMode('login')} className={"flex-1 rounded-md px-3 py-2 text-[12px] font-medium transition " + (mode === 'login' ? 'bg-white text-ink shadow-sm' : 'text-ink/50 hover:text-ink')}>Log in</button>
            <button type="button" onClick={() => setMode('signup')} className={"flex-1 rounded-md px-3 py-2 text-[12px] font-medium transition " + (mode === 'signup' ? 'bg-white text-ink shadow-sm' : 'text-ink/50 hover:text-ink')}>Sign up</button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label htmlFor="join-name" className="mb-1.5 block text-[11px] font-medium text-ink/55">Name</label>
                <input id="join-name" name="name" type="text" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="Your name" autoComplete="name" />
              </div>
            )}
            <div>
              <label htmlFor="join-email" className="mb-1.5 block text-[11px] font-medium text-ink/55">Email</label>
              <input id="join-email" name="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="you@example.com" autoComplete="email" />
            </div>
            <div>
              <label htmlFor="join-password" className="mb-1.5 block text-[11px] font-medium text-ink/55">Password</label>
              <input id="join-password" name="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="input" placeholder="At least 6 characters" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
            </div>
            {error && <p role="alert" className="rounded-lg bg-[#fbefed] px-3 py-2 text-[12px] text-[#a94438]">{error}</p>}
            <button type="submit" disabled={busy !== ''} className="btn-ghost w-full !py-3">{busy === 'form' ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Create fan account'}</button>
          </form>

          <div className="mt-5 border-t border-ink/[0.07] pt-4">
            <button type="button" onClick={handleAdmin} disabled={busy !== ''} className="text-[11px] font-medium text-ink/40 underline underline-offset-2 hover:text-ink/70">{busy === 'admin' ? 'Opening admin...' : 'Use admin demo'}</button>
            <p className="mt-2 text-[10px] leading-relaxed text-ink/35">Demo sign-in creates a fresh guest fan. Guests can predict and chat, but are not admins.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
