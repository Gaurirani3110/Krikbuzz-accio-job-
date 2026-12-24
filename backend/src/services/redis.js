import { randomUUID } from 'crypto';
import { config } from '../config.js';

let pub = null;
let sub = null;
let enabled = false;
let onMatchMessage = null;
export const instanceId = `inst_${process.pid}_${randomUUID().slice(0, 8)}`;

function channelFor(matchId) {
  return `${config.redisPrefix}:match:${matchId}`;
}

export function redisEnabled() {
  return enabled;
}

export async function initRedis({ onMessage } = {}) {
  if (!config.redisUrl) {
    console.log('[redis] REDIS_URL not set. Using in-memory hub.');
    return false;
  }
  try {
    const { createClient } = await import('redis');
    pub = createClient({ url: config.redisUrl });
    sub = pub.duplicate();
    pub.on('error', (e) => console.error('[redis:pub]', e.message));
    sub.on('error', (e) => console.error('[redis:sub]', e.message));
    await pub.connect();
    await sub.connect();
    onMatchMessage = onMessage || null;
    const prefix = `${config.redisPrefix}:match:`;
    await sub.pSubscribe(`${prefix}*`, (raw, channel) => {
      try {
        const matchId = channel.slice(prefix.length);
        const envelope = JSON.parse(raw);
        if (envelope.origin === instanceId) return;
        if (onMatchMessage) onMatchMessage(matchId, envelope.data, envelope.origin);
      } catch (e) {
        console.error('[redis:message]', e.message);
      }
    });
    enabled = true;
    console.log('[redis] connected for pub/sub');
    return true;
  } catch (e) {
    console.error('[redis] unavailable, using in-memory hub:', e.message);
    enabled = false;
    try { pub?.disconnect(); } catch { /* ignore */ }
    try { sub?.disconnect(); } catch { /* ignore */ }
    pub = null;
    sub = null;
    return false;
  }
}

export async function closeRedis() {
  enabled = false;
  try { await sub?.quit(); } catch { /* ignore */ }
  try { await pub?.quit(); } catch { /* ignore */ }
  sub = null;
  pub = null;
}

export async function publishMatch(matchId, payload) {
  if (!enabled || !pub) return false;
  try {
    await pub.publish(channelFor(matchId), JSON.stringify({ origin: instanceId, data: payload }));
    return true;
  } catch (e) {
    console.error('[redis:publish]', e.message);
    return false;
  }
}

/** Acquire a short-lived distributed lock. Returns a token or null. */
export async function acquireLock(name, ttlMs = 3000) {
  if (!enabled || !pub) return 'local';
  const key = `${config.redisPrefix}:lock:${name}`;
  const token = `${instanceId}:${randomUUID()}`;
  try {
    const ok = await pub.set(key, token, { NX: true, PX: ttlMs });
    return ok ? token : null;
  } catch (e) {
    console.error('[redis:lock]', e.message);
    return 'local';
  }
}

/** Renew or take leadership key. Returns true when this instance holds it. */
export async function ensureLeader(name = 'sim:leader', ttlMs = 7000) {
  if (!enabled || !pub) return true;
  const key = `${config.redisPrefix}:${name}`;
  try {
    const current = await pub.get(key);
    if (current === instanceId) {
      await pub.pExpire(key, ttlMs);
      return true;
    }
    if (current) return false;
    const ok = await pub.set(key, instanceId, { NX: true, PX: ttlMs });
    return !!ok;
  } catch (e) {
    console.error('[redis:leader]', e.message);
    return true;
  }
}

const releaseScript = `
if redis.call("get", KEYS[1]) == ARGV[1] then
  return redis.call("del", KEYS[1])
else
  return 0
end`;

export async function releaseLock(name, token) {
  if (!enabled || !pub || !token || token === 'local') return;
  const key = `${config.redisPrefix}:lock:${name}`;
  try {
    await pub.eval(releaseScript, { keys: [key], arguments: [token] });
  } catch (e) {
    console.error('[redis:unlock]', e.message);
  }
}
