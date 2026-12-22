import { WebSocketServer } from 'ws';
import { verifyToken } from '../utils/auth.js';
import { Delivery } from '../models/Delivery.js';

const rooms = new Map(); // matchId -> Set<ws>

function getRoom(matchId) {
  if (!rooms.has(matchId)) rooms.set(matchId, new Set());
  return rooms.get(matchId);
}

export function broadcast(matchId, payload) {
  const room = rooms.get(matchId);
  if (!room) return;
  const data = JSON.stringify(payload);
  for (const ws of room) {
    if (ws.readyState === 1) {
      try { ws.send(data); } catch {}
    }
  }
}

export function attachWebSocket(server) {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', async (req, socket, head) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host}`);
      if (url.pathname !== '/ws') {
        socket.destroy();
        return;
      }
      const matchId = url.searchParams.get('matchId');
      const since = Number(url.searchParams.get('since') || 0);
      if (!matchId) { socket.destroy(); return; }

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
    const room = getRoom(ws.matchId);
    room.add(ws);

    // Send missed deliveries in sequence order first (reconnect support)
    try {
      const missed = await Delivery.find({ matchId: ws.matchId, seq: { $gt: ws.since } }).sort({ seq: 1 }).lean();
      for (const ball of missed) {
        if (ws.readyState !== 1) break;
        ws.send(JSON.stringify({ ...ball, type: 'ball' }));
      }
    } catch (e) {
      console.error('[ws] catch-up error', e.message);
    }

    ws.on('close', () => {
      room.delete(ws);
      if (room.size === 0) rooms.delete(ws.matchId);
    });

    // Keep alive / ignore incoming messages
    ws.on('message', () => {});
  });

  return wss;
}
