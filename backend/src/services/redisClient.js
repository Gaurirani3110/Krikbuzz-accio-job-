import { config } from '../config.js';

let clientPromise = null;

export async function getRedisClient() {
  if (!config.redisUrl) return null;
  if (!clientPromise) {
    clientPromise = (async () => {
      try {
        const { createClient } = await import('redis');
        const client = createClient({ url: config.redisUrl });
        client.on('error', (e) => console.error('[redis:rate-limit]', e.message));
        await client.connect();
        return client;
      } catch (e) {
        console.error('[redis:rate-limit] unavailable:', e.message);
        return null;
      }
    })();
  }
  return clientPromise;
}

export async function closeRedisClient() {
  try {
    const c = await clientPromise;
    await c?.quit();
  } catch { /* ignore */ }
  clientPromise = null;
}
