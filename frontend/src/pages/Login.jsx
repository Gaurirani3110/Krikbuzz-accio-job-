import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/home';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-cream">
      <div className="relative hidden lg:flex flex-col justify-between bg-stadium-soft bg-cover bg-center p-10 text-white">
        <Link to="/" className="flex items-center gap-3">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-lime-500 text-pitch-950">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="8" /><path d="M7 16c2.5-1 4.5-3 5.5-5.5S14.5 6 16 5" /></svg>
          </div>
          <span className="font-display text-3xl font-semibold tracking-wide">KRIKBUZZ <span className="text-lime-400">LIVE</span></span>
        </Link>
        <div className="max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime-400">Welcome back to the match centre</p>
          <h1 className="mt-4 font-display text-6xl leading-[0.95] font-semibold tracking-wide">THE GAME<br /><span className="text-lime-400">NEVER STOPS.</span></h1>
          <p className="mt-5 text-white/70">Sign in to follow live balls, make predictions, and chat with fans in real time.</p>
        </div>
        <p className="text-sm text-white/45">Demo data is clearly labeled. Built for live cricket fans.</p>
      </div>

      <div className="flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link to="/" className="lg:hidden inline-flex items-center gap-2 text-pitch-900 mb-8">
            <span className="font-display text-2xl font-semibold">KRIKBUZZ <span className="text-pitch-700">LIVE</span></span>
          </Link>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-pitch-700">Fan account</p>
          <h2 className="mt-3 font-display text-5xl leading-none font-semibold tracking-wide text-pitch-950">Sign in</h2>
          <p className="mt-3 text-slate-600">Enter your details to get back to the live action.</p>

          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            <div>
              <label className="label" htmlFor="email">Email address</label>
              <input id="email" type="email" className="input" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <input id="password" type="password" className="input" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" required />
            </div>
            <button type="submit" className="btn-primary w-full !py-3.5" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-sm text-slate-600">
            New to Krikbuzz Live?{' '}
            <Link to="/signup" className="font-semibold text-pitch-800 underline decoration-lime-500 underline-offset-4">Create an account</Link>
          </p>
          <div className="mt-8 rounded-xl border border-pitch-900/10 bg-white p-4 text-sm text-slate-600">
            <p className="font-medium text-pitch-950">Demo tip</p>
            <p className="mt-1">Create a fan account, or use an admin account configured in the database to access admin-only simulation controls.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
