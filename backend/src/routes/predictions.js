import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { Prediction } from '../models/Prediction.js';
import { Delivery } from '../models/Delivery.js';
import { Match } from '../models/Match.js';
import { User } from '../models/User.js';
import { ensureDemoMatch } from '../services/simulator.js';

const router = express.Router();

function toPublic(p) {
  return {
    id: String(p._id),
    matchId: p.matchId,
    userId: String(p.userId),
    innings: p.innings,
    over: p.over,
    bucket: p.bucket,
    status: p.status,
    pointsAwarded: p.pointsAwarded || 0,
    actualRuns: p.actualRuns ?? null,
    actualBucket: p.actualBucket ?? null,
  };
}

router.post('/:id/predictions', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { innings, over, bucket } = req.body || {};
    const allowed = ['0-5', '6-10', '11+'];
    if (![1,2].includes(Number(innings))) return res.status(400).json({ detail: 'innings must be 1 or 2' });
    if (!Number.isInteger(Number(over)) || Number(over) < 0) return res.status(400).json({ detail: 'over must be a non-negative integer' });
    if (!allowed.includes(bucket)) return res.status(400).json({ detail: 'bucket must be 0-5, 6-10, or 11+' });

    const match = id === 'demo' ? await ensureDemoMatch() : await Match.findOne({ matchId: id });
    if (!match) return res.status(404).json({ detail: 'Match not found' });
    if (match.status === 'completed') return res.status(400).json({ detail: 'Match is completed. Predictions are closed.' });
    if (Number(innings) !== match.innings) return res.status(400).json({ detail: 'Predictions are only allowed for the current innings.' });

    const overNum = Number(over);
    if (overNum >= (match.oversLimit || 20)) return res.status(400).json({ detail: 'Over is outside the innings limit.' });

    // Lock rule: cannot predict once over has started
    const startedBall = await Delivery.findOne({ matchId: id, innings: Number(innings), over: overNum }).lean();
    if (startedBall || overNum < (match.currentOver || 0) || (overNum === (match.currentOver || 0) && (match.currentBallInOver || 0) > 0)) {
      return res.status(400).json({ detail: 'Prediction locked. You can only predict an over before it starts.' });
    }

    const pred = await Prediction.create({
      matchId: id,
      userId: req.user._id,
      userName: req.user.name,
      innings: Number(innings),
      over: overNum,
      bucket,
      status: 'locked',
      pointsAwarded: 0,
      actualRuns: null,
      actualBucket: null,
    });
    return res.status(201).json(toPublic(pred));
  } catch (e) {
    if (e && e.code === 11000) return res.status(409).json({ detail: 'You have already made a prediction for this over.' });
    return res.status(500).json({ detail: 'Could not save prediction' });
  }
});

router.get('/:id/predictions/me', requireAuth, async (req, res) => {
  const { id } = req.params;
  const items = await Prediction.find({ matchId: id, userId: req.user._id }).sort({ innings: 1, over: 1 }).lean();
  res.json({ predictions: items.map(toPublic) });
});

router.get('/:id/leaderboard', async (req, res) => {
  const { id } = req.params;
  const rows = await Prediction.aggregate([
    { $match: { matchId: id } },
    { $group: {
      _id: '$userId',
      name: { $last: '$userName' },
      points: { $sum: '$pointsAwarded' },
      predictions: { $sum: 1 },
      exact: { $sum: { $cond: [{ $eq: ['$pointsAwarded', 10] }, 1, 0] } },
      adjacent: { $sum: { $cond: [{ $eq: ['$pointsAwarded', 3] }, 1, 0] } },
      scored: { $sum: { $cond: [{ $eq: ['$status', 'scored'] }, 1, 0] } },
    }},
    { $sort: { points: -1, exact: -1, predictions: -1 } },
  ]);

  const result = [];
  let rank = 1;
  for (const r of rows) {
    const u = await User.findById(r._id).lean();
    const scored = r.scored || 0;
    const correct = (r.exact || 0) + (r.adjacent || 0);
    result.push({
      rank: rank++,
      userId: String(r._id),
      name: u?.name || r.name || 'Fan',
      avatar: u?.avatar || null,
      points: r.points || 0,
      predictions: r.predictions || 0,
      exact: r.exact || 0,
      adjacent: r.adjacent || 0,
      accuracy: scored ? Number(((correct / scored) * 100).toFixed(1)) : 0,
    });
  }
  res.json(result);
});

export default router;
