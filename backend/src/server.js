import http from 'http';
import { config, assertProductionConfig } from './config.js';
import { connectDb, disconnectDb, ensureIndexes } from './db.js';
import { createApp } from './app.js';
import { User } from './models/User.js';
import { Match } from './models/Match.js';
import { Delivery } from './models/Delivery.js';
import { Prediction } from './models/Prediction.js';
import { ChatMessage } from './models/ChatMessage.js';
import { InningsSummary } from './models/InningsSummary.js';
import { PushSubscription } from './models/PushSubscription.js';
import { seedAdmin } from './services/seedAdmin.js';
import { initRedis, closeRedis, instanceId } from './services/redis.js';
import { closeRedisClient } from './services/redisClient.js';
import { attachWebSocket, deliverLocal } from './services/ws.js';
import { ensureDemoMatch } from './services/simulator.js';
import { startSimulator, stopSimulator } from './services/liveEngine.js';

export async function startServer({
  connect = true,
  mongoUri = config.mongodbUri,
  port = config.port,
  startSim = config.simulateOnStart === true,
  immediate = false,
} = {}) {
  assertProductionConfig();
  if (connect) await connectDb(mongoUri);
  await ensureIndexes([User, Match, Delivery, Prediction, ChatMessage, InningsSummary, PushSubscription]);
  await seedAdmin();
  await ensureDemoMatch();

  await initRedis({
    onMessage: (matchId, data, origin) => {
      if (origin !== instanceId) deliverLocal(matchId, data);
    },
  });

  const app = createApp();
  const server = http.createServer(app);
  const wss = attachWebSocket(server);

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, () => {
      server.off('error', reject);
      resolve();
    });
  });

  if (startSim) startSimulator({ immediate });
  const actualPort = server.address()?.port || port;
  console.log(`[server] listening on http://localhost:${actualPort}`);

  let closed = false;
  async function close() {
    if (closed) return;
    closed = true;
    stopSimulator();
    for (const ws of wss.clients) {
      try { ws.terminate(); } catch { /* ignore */ }
    }
    try { wss.close(); } catch { /* ignore */ }
    await new Promise((resolve) => server.close(() => resolve()));
    await closeRedis();
    await closeRedisClient();
    if (connect) await disconnectDb();
  }

  return { app, server, wss, port: actualPort, close };
}
