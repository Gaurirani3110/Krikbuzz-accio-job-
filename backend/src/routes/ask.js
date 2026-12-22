import express from 'express';
import { Match } from '../models/Match.js';
import { Delivery } from '../models/Delivery.js';
import { ensureDemoMatch } from '../services/simulator.js';
import { answerMatchQuestion } from '../services/ai.js';

const router = express.Router();

router.post('/:id/ask', async (req, res) => {
  const { id } = req.params;
  const question = String((req.body || {}).question || '').trim();
  if (!question) return res.status(400).json({ detail: 'question is required' });
  if (question.length > 300) return res.status(400).json({ detail: 'Question is too long' });

  let match = null;
  if (id === 'demo') match = await ensureDemoMatch();
  else match = await Match.findOne({ matchId: id }).lean();

  if (!match) {
    // allow sample matches
    const samples = {
      'upcoming-1': { matchId: 'upcoming-1', status: 'upcoming', innings: 1, battingTeam: 'IND', bowlingTeam: 'ENG', score: { IND:{runs:0,wickets:0,overs:'0.0',runRate:0} }, teamA:{shortName:'IND'}, teamB:{shortName:'ENG'} },
      'completed-1': { matchId: 'completed-1', status: 'completed', innings: 2, battingTeam: 'NZ', bowlingTeam: 'SA', score: { SA:{runs:182,wickets:6,overs:'20.0',runRate:9.1}, NZ:{runs:176,wickets:8,overs:'20.0',runRate:8.8} }, teamA:{shortName:'SA'}, teamB:{shortName:'NZ'}, result:'SA won by 6 runs' }
    };
    match = samples[id];
    if (!match) return res.status(404).json({ detail: 'Match not found' });
  }

  const balls = await Delivery.find({ matchId: id }).sort({ seq: 1 }).lean();
  const answer = await answerMatchQuestion(question, match, balls);
  res.json({ answer });
});

export default router;
