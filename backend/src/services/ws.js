import { WebSocketServer } from 'ws';
import { Delivery } from '../models/Delivery.js';
import { publishMatch } from './redis.js';

const rooms = new Map(); // matchId -> Set<ws>
let publishFn = publishMatch;

/** Test helper: override the Redis publish function. */
export function setPublishFunction(fn) {
  publishFn = fn || publishMatch;
}

function getRoom(matchId) {
  if (!rooms.has(matchId)) rooms.set(matchId, new Set());
  return rooms.get(matchId);
}

/** Send to local sockets only. */
export function deliverLocal(matchId, payload) {
  const room = rooms.get(matchId);
  if (!room || !room.size) return 0;
  const data = JSON.stringify(payload);
  let sent = 0;
  for (const ws of room) {
    if (ws.readyState !== 1) continue;
    if (!ws.catchUpDone) {
      // Hold live events until catch-up replay finishes. This guarantees
      // missed balls arrive in order before any live ball.
      ws.pending.push(payload);
      continue;
    }
    try {
      ws.send(data);
      sent += 1;
    } catch { /* socket closed mid-send */ }
  }
  return sent;
}

/** Fan-out to this instance and (when Redis is configured) to all instances. */
export function broadcast(matchId, payload) {
  deliverLocal(matchId, payload);
  if (publishFn) {
    try {
      const res = publishFn(matchId, payload);
      if (res && typeof res.catch === 'function') {
        res.catch((e) => console.error('[ws] publish failed', e.message));
      }
    } catch (e) {
      console.error('[ws] publish failed', e.message);
    }
  }
}

function removeSocket(ws) {
  const room = rooms.get(ws.matchId);
  if (!room) return;
  room.delete(ws);
  if (room.size === 0) rooms.delete(ws.matchId);
}

export function attachWebSocket(server) {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      if (url.pathname !== '/ws') {
        socket.destroy();
        return;
      }
      const matchId = url.searchParams.get('matchId');
      if (!matchId) {
        socket.destroy();
        return;
      }
      const rawSince = url.searchParams.get('since');
      const parsed = Number(rawSince);
      const since = rawSince === null || rawSince === '' || !Number.isFinite(parsed) || parsed < 0
        ? 0
        : Math.floor(parsed);

      wss.handleUpgrade(req, socket, head, (ws) => {
        ws.matchId = matchId;
        ws.since = since;
        wss.emit('connection', ws, req);
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', async (ws) => {
    ws.pending = [];
    ws.catchUpDone = false;
    ws.lastSentSeq = ws.since;
    ws.isAlive = true;
    const room = getRoom(ws.matchId);

    // Register handlers and room BEFORE any await.
    ws.on('pong', () => { ws.isAlive = true; });
    ws.on('close', () => removeSocket(ws));
    ws.on('error', () => removeSocket(ws));
    ws.on('message', () => {});
    room.add(ws);

    try {
      const missed = await Delivery.find({ matchId: ws.matchId, seq: { $gt: ws.since } })
        .sort({ seq: 1 })
        .lean();
      for (const ball of missed) {
        if (ws.readyState !== 1) break;
        const payload = { ...ball, type: 'ball' };
        ws.send(JSON.stringify(payload));
        ws.lastSentSeq = Math.max(ws.lastSentSeq, Number(ball.seq || 0));
      }
    } catch (e) {
      console.error('[ws] catch-up error', e.message);
    }

    if (ws.readyState !== 1) {
      removeSocket(ws);
      return;
    }

    ws.catchUpDone = true;
    const queued = ws.pending.splice(0);
    for (const payload of queued) {
      if (ws.readyState !== 1) break;
      if (payload?.type === 'ball') {
        const seq = Number(payload.seq || 0);
        // A ball can land in both the DB catch-up and the live queue.
        if (seq <= ws.lastSentSeq) continue;
        ws.lastSentSeq = seq;
      }
      try {
        ws.send(JSON.stringify(payload));
      } catch { break; }
    }
  });

  // Heartbeat so dead mobile connections are cleaned up.
  const heartbeat = setInterval(() => {
    for (const room of rooms.values()) {
      for (const ws of room) {
        if (ws.isAlive === false) {
          try { ws.terminate(); } catch { /* ignore */ }
          continue;
        }
        ws.isAlive = false;
        try { ws.ping(); } catch { /* ignore */ }
      }
    }
  }, 30000);
  heartbeat.unref?.();

  wss.on('close', () => clearInterval(heartbeat));

  return wss;
}

export function roomSize(matchId) {
  return rooms.get(matchId)?.size || 0;
}
