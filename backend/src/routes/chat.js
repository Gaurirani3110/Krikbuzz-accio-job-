import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { ChatMessage } from '../models/ChatMessage.js';
import { ensureDemoMatch } from '../services/simulator.js';
import { checkRateLimit } from '../services/rateLimit.js';
import { moderateMessage } from '../services/ai.js';
import { broadcast } from '../services/ws.js';
import { Match } from '../models/Match.js';

const router = express.Router();

router.get('/:id/chat', async (req, res) => {
  const { id } = req.params;
  if (id === 'demo') await ensureDemoMatch();
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 50)));
  const msgs = await ChatMessage.find({ matchId: id }).sort({ createdAt: -1 }).limit(limit).lean();
  msgs.reverse();
  res.json(msgs.map(m => ({
    id: String(m._id), matchId: m.matchId, userId: String(m.userId),
    userName: m.userName, avatar: m.avatar || null, text: m.text, createdAt: m.createdAt,
  })));
});

router.post('/:id/chat', requireAuth, async (req, res) => {
  const { id } = req.params;
  const text = String((req.body || {}).text || '').trim();
  if (!text) return res.status(400).json({ detail: 'Message text is required' });
  if (text.length > 300) return res.status(400).json({ detail: 'Message is too long (max 300 chars)' });

  if (id === 'demo') await ensureDemoMatch();
  else {
    const exists = await Match.findOne({ matchId: id }).lean();
    const sampleIds = ['upcoming-1', 'completed-1'];
    if (!exists && !sampleIds.includes(id)) return res.status(404).json({ detail: 'Match not found' });
  }

  const rl = checkRateLimit(`chat:${id}:${String(req.user._id)}`, { limit: 5, windowMs: 10_000 });
  if (!rl.allowed) return res.status(429).json({ detail: 'Rate limit exceeded. Max 5 messages per 10 seconds.' });

  const mod = await moderateMessage(text);
  if (!mod.allowed) return res.status(422).json({ detail: mod.reason || 'Message blocked by moderation.' });

  const doc = await ChatMessage.create({
    matchId: id, userId: req.user._id, userName: req.user.name, avatar: req.user.avatar || null, text,
  });
  const msg = { id: String(doc._id), matchId: id, userId: String(req.user._id), userName: req.user.name, avatar: req.user.avatar || null, text: doc.text, createdAt: doc.createdAt };
  broadcast(id, { type: 'chat', message: msg });
  res.status(201).json(msg);
});

export default router;
