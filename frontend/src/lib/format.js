export function formatOver(over, ball) {
  // over is 0-based over index, ball is 1-based legal ball in over
  if (over === undefined || over === null) return '0.0';
  return `${over}.${ball || 0}`;
}

export function formatDateTime(iso) {
  if (!iso) return 'TBD';
  const d = new Date(iso);
  return d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

export function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('') || 'U';
}

export function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function bucketLabel(bucket) {
  if (bucket === '0-5') return '0–5 runs';
  if (bucket === '6-10') return '6–10 runs';
  if (bucket === '11+') return '11+ runs';
  return bucket;
}
