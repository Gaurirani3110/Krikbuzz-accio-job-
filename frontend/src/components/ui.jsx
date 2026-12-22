import React from 'react';
import { cx } from '../lib/format';
import { useTheme } from '../context/ThemeContext';

export function ThemeToggle({ className = '' }) {
  const { isDark, toggle } = useTheme();
  return (
    <button
      onClick={toggle}
      className={cx('inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition',
        isDark ? 'border-white/15 bg-white/5 text-white hover:bg-white/10' : 'border-pitch-900/10 bg-white text-pitch-900 hover:bg-slate-50',
        className)}
      aria-label="Toggle theme"
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8 6 18M18 6l1.8-1.8"/></svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 1 0 9.8 9.8Z"/></svg>
      )}
      <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
}

export function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-pitch-700 dark:text-lime-400">{eyebrow}</p>}
        <h1 className="font-display text-4xl leading-none font-semibold tracking-wide text-pitch-950 dark:text-white sm:text-5xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300 sm:text-base">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Card({ className, children }) {
  return <div className={cx('card', className)}>{children}</div>;
}

export function Stat({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-pitch-900/10 bg-white p-4 dark:border-white/10 dark:bg-[#12243a]">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-2 font-display text-3xl leading-none text-pitch-950 dark:text-white">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p>}
    </div>
  );
}

export function Badge({ tone = 'default', children, className }) {
  const tones = {
    default: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
    live: 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-400/20',
    demo: 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/20',
    upcoming: 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-500/15 dark:text-blue-200 dark:border-blue-400/20',
    done: 'bg-slate-100 text-slate-700 border border-slate-200 dark:bg-white/10 dark:text-slate-200 dark:border-white/10',
    lime: 'bg-lime-500/15 text-pitch-900 border border-lime-500/30 dark:text-lime-300',
  };
  return <span className={cx('chip', tones[tone] || tones.default, className)}>{children}</span>;
}

export function Spinner({ label = 'Loading...' }) {
  return (
    <div className="flex items-center gap-3 py-10 justify-center text-slate-600 dark:text-slate-300">
      <span className="h-4 w-4 rounded-full border-2 border-pitch-900/20 border-t-pitch-900 dark:border-white/20 dark:border-t-lime-400 animate-spin" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-pitch-900/20 bg-white px-6 py-10 text-center dark:border-white/15 dark:bg-[#12243a]">
      <h3 className="text-lg font-semibold text-pitch-950 dark:text-white">{title}</h3>
      {description && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-5 text-red-800 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
      <p className="font-medium">Something went wrong</p>
      <p className="mt-1 text-sm text-red-700 dark:text-red-200/80">{message}</p>
      {onRetry && <button onClick={onRetry} className="mt-3 text-sm font-semibold underline">Try again</button>}
    </div>
  );
}
