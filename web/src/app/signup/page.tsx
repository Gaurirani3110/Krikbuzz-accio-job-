'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useKrikStore } from '@/store/useKrikStore';
import { IconArrowLeft } from '@/components/icons';

export default function SignupPage() {
  const router = useRouter();
  const user = useKrikStore(s => s.user);
  const signup = useKrikStore(s => s.signup);
  const joinDemo = useKrikStore(s => s.joinDemo);
  const loginAdminDemo = useKrikStore(s => s.loginAdminDemo);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => { if (user) router.replace('/'); }, [user, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setBusy('form');
    try { await signup(name.trim(), email.trim(), password); router.push('/'); }
    catch (err) { setError((err as Error).message || 'Could not create account. Try a different email.'); }
    finally { setBusy(''); }
  }
  async function demo() {
    setError(''); setBusy('demo');
    try { await joinDemo(); router.push('/'); }
    catch (err) { setError((err as Error).message || 'Could not sign in as demo fan.'); }
    finally { setBusy(''); }
  }
  async function admin() {
    setError(''); setBusy('admin');
    try { await loginAdminDemo(); router.push('/'); }
    catch (err) { setError((err as Error).message || 'Could not sign in as admin demo.'); }
    finally { setBusy(''); }
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[1240px] px-4 pb-16 pt-5 md:px-6 md:pt-8">
      <div className="mx-auto max-w-md">
        <Link href="/" className="inline-flex items-center gap-2 text-[12px] font-medium text-ink/55 hover:text-ink"><IconArrowLeft className="h-4 w-4" /> Back to match</Link>
        <div className="mt-6 surface p-5 sm:p-6">
          <p className="text-[11px] font-medium text-ink/45">Account</p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-[-0.03em] text-ink">Create account</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-ink/55">Create an account to predict the next over, chat, and appear on the leaderboard.</p>

          <form onSubmit={submit} className="mt-5 space-y-3.5">
            <div>
              <label htmlFor="signup-name" className="mb-1.5 block text-[11px] font-medium text-ink/55">Name</label>
              <input id="signup-name" name="name" type="text" required autoComplete="name" className="input" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label htmlFor="signup-email" className="mb-1.5 block text-[11px] font-medium text-ink/55">Email</label>
              <input id="signup-email" name="email" type="email" required autoComplete="email" className="input" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label htmlFor="signup-password" className="mb-1.5 block text-[11px] font-medium text-ink/55">Password</label>
              <input id="signup-password" name="password" type="password" required autoComplete="new-password" minLength={6} className="input" placeholder="At least 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            {error && <p role="alert" className="rounded-lg bg-[#fbefed] px-3 py-2 text-[12px] text-[#a94438]">{error}</p>}
            <button type="submit" disabled={busy === 'form'} className="btn-primary w-full !py-3">{busy === 'form' ? 'Creating account...' : 'Create account'}</button>
          </form>

          <div className="my-5 flex items-center gap-3"><span className="h-px flex-1 bg-ink/[0.08]" /><span className="text-[10px] font-medium text-ink/35">or</span><span className="h-px flex-1 bg-ink/[0.08]" /></div>

          <button type="button" onClick={demo} disabled={busy === 'demo'} className="btn-ghost w-full !justify-start !py-3 !text-left">
            <span>
              <span className="block text-[13px] font-medium text-ink">Continue as demo fan</span>
              <span className="mt-0.5 block text-[10px] font-normal text-ink/45">No password. Creates a fresh guest fan for testing.</span>
            </span>
          </button>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <Link href="/login" className="font-medium text-turf hover:underline">Already have an account? Log in</Link>
            <button type="button" onClick={admin} disabled={busy === 'admin'} className="text-ink/40 hover:text-ink/70">{busy === 'admin' ? 'Opening admin...' : 'Use admin demo'}</button>
          </div>
        </div>
        <p className="mt-4 text-[10px] leading-relaxed text-ink/35">Demo sign-in creates a fresh guest fan. Guests can predict and chat, but are not admins.</p>
      </div>
    </main>
  );
}
