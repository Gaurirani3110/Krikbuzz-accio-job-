export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(' ');
}

export function initials(name?: string | null) {
  if (!name) return 'KB';
  return name.split(/\s+/).filter(Boolean).map(p => p[0]).slice(0, 2).join('').toUpperCase();
}

export function ballLabel(b: { over: number; ball: number }) {
  return `${b.over}.${b.ball}`;
}

export function ballToken(b: { isWicket: boolean; totalRuns: number; extraType: string | null }) {
  if (b.isWicket) return 'W';
  if (b.extraType === 'wide') return 'wd';
  if (b.extraType === 'noball') return 'nb';
  if (b.extraType === 'bye') return 'b';
  if (b.extraType === 'legbye') return 'lb';
  return String(b.totalRuns);
}

export function outcomeWord(b: { isWicket: boolean; totalRuns: number; extraType: string | null }) {
  if (b.isWicket) return 'Wicket';
  if (b.extraType === 'wide') return 'Wide';
  if (b.extraType === 'noball') return 'No ball';
  if (b.totalRuns === 6) return 'Six';
  if (b.totalRuns === 4) return 'Four';
  if (b.totalRuns === 0) return 'Dot ball';
  return `${b.totalRuns} run${b.totalRuns === 1 ? '' : 's'}`;
}

export function formatTime(iso?: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(iso?: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function relativeTime(iso?: string | null) {
  if (!iso) return '';
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const diff = Math.max(0, Date.now() - t);
  if (diff < 10000) return 'just now';
  if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  return formatTime(iso);
}
