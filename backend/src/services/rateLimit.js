import { config } from '../config.js';

const windows = new Map(); // key -> [timestamps]

function memoryLimit(key, { limit, windowMs }) {
  const now = Date.now();
  const arr = (windows.get(key) || []).filter(t => now - t < windowMs);
  if (arr.length >= limit) {
    windows.set(key, arr);
    return { allowed: false, retryAfterMs: Math.max(0, windowMs - (now - arr[0])) };
  }
  arr.push(now);
  windows.set(key, arr);
  return { allowed: true };
}

const slidingScript = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local member = ARGV[4]
redis.call('ZREMRANGEBYSCORE', key, '-inf', now - window)
local count = redis.call('ZCARD', key)
if count >= limit then
  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
  local retry = window
  if oldest[2] then retry = window - (now - tonumber(oldest[2])) end
  return {0, retry}
end
redis.call('ZADD', key, now, member)
redis.call('PEXPIRE', key, window)
return {1, 0}
`;

/**
 * Sliding-window rate limit. Uses Redis when REDIS_URL is set so limits hold
 * across multiple API instances. Falls back to an in-memory window.
 */
export async function checkRateLimit(key, { limit, windowMs }) {
  if (config.redisUrl) {
    try {
      const { getRedisClient } = await import('./redisClient.js');
      const client = await getRedisClient();
      if (client) {
        const now = Date.now();
        const member = `${now}:${Math.random().toString(36).slice(2)}`;
        const res = await client.eval(slidingScript, {
          keys: [`${config.redisPrefix}:rl:${key}`],
          arguments: [String(now), String(windowMs), String(limit), member],
        });
        const allowed = Number(res?.[0]) === 1;
        return { allowed, retryAfterMs: allowed ? 0 : Math.max(0, Number(res?.[1]) || 0) };
      }
    } catch (e) {
      console.error('[rate-limit] redis fallback:', e.message);
    }
  }
  return memoryLimit(key, { limit, windowMs });
}

export function resetRateLimits() {
  windows.clear();
}
