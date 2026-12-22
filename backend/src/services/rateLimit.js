const windows = new Map(); // key -> [timestamps]

export function checkRateLimit(key, { limit, windowMs }) {
  const now = Date.now();
  const arr = (windows.get(key) || []).filter(t => now - t < windowMs);
  if (arr.length >= limit) {
    windows.set(key, arr);
    return { allowed: false, retryAfterMs: windowMs - (now - arr[0]) };
  }
  arr.push(now);
  windows.set(key, arr);
  return { allowed: true };
}
