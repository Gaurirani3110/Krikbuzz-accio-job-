import express from 'express';
import { Match } from '../models/Match.js';
import { Delivery } from '../models/Delivery.js';
import { ensureDemoMatch } from '../services/simulator.js';
import { answerMatchQuestion } from '../services/ai.js';
import { SAMPLE_MATCHES } from './matches.js';

const router = express.Router();

router.post('/:id/ask', async (req, res, next) => {
  try {
    const { id } = req.params;
    const question = String((req.body || {}).question || '').trim();
    if (!question) return res.status(400).json({ detail: 'question is required' });
    if (question.length > 300) return res.status(400).json({ detail: 'Question is too long (max 300 chars)' });

    let match = null;
    if (id === 'demo') match = (await ensureDemoMatch()).toObject();
    else {
      const doc = await Match.findOne({ matchId: id }).lean();
      match = doc || SAMPLE_MATCHES.find(s => s.matchId === id) || null;
    }
    if (!match) return res.status(404).json({ detail: 'Match not found' });

    const balls = await Delivery.find({ matchId: id }).sort({ seq: 1 }).lean();
    const answer = await answerMatchQuestion(question, match, balls);
    res.json({ answer });
  } catch (e) { next(e); }
});

export default router;
