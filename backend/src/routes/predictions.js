import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { Prediction } from '../models/Prediction.js';
import { Delivery } from '../models/Delivery.js';
import { Match } from '../models/Match.js';
import { User } from '../models/User.js';
import { ensureDemoMatch } from '../services/simulator.js';
import { nextOverFor } from '../utils/public.js';

const router = express.Router();
export const ALLOWED_BUCKETS = ['0-5', '6-10', '11+'];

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

async function findMatch(id) {
  if (id === 'demo') return ensureDemoMatch();
  return Match.findOne({ matchId: id });
}

router.post('/:id/predictions', requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { innings, over, bucket } = req.body || {};
    const inningsNum = Number(innings);
    const overNum = Number(over);
    if (![1, 2].includes(inningsNum)) return res.status(400).json({ detail: 'innings must be 1 or 2' });
    if (!Number.isInteger(overNum) || overNum < 0) return res.status(400).json({ detail: 'over must be a non-negative integer' });
    if (!ALLOWED_BUCKETS.includes(bucket)) return res.status(400).json({ detail: 'bucket must be 0-5, 6-10, or 11+' });

    const match = await findMatch(id);
    if (!match) return res.status(404).json({ detail: 'Match not found' });
    if (match.status !== 'live') return res.status(400).json({ detail: 'Predictions are closed for this match.' });
    if (inningsNum !== match.innings) return res.status(400).json({ detail: 'Predictions are only allowed for the current innings.' });
    if (overNum >= (match.oversLimit || 20)) return res.status(400).json({ detail: 'Over is outside the innings limit.' });

    const nextOver = nextOverFor(match.toObject ? match.toObject() : match);
    if (nextOver === null) return res.status(400).json({ detail: 'Prediction locked. No next over is open for predictions.' });
    if (overNum < nextOver) return res.status(400).json({ detail: 'Prediction locked. That over has already started.' });
    if (overNum > nextOver) return res.status(400).json({ detail: `Only the next over (over ${nextOver}) is open for predictions.` });

    // Re-check against deliveries to close the race with the simulator tick.
    const startedBall = await Delivery.findOne({ matchId: id, innings: inningsNum, over: overNum }).lean();
    if (startedBall) return res.status(400).json({ detail: 'Prediction locked. That over has already started.' });

    const pred = await Prediction.create({
      matchId: id,
      userId: req.user._id,
      userName: req.user.name,
      innings: inningsNum,
      over: overNum,
      bucket,
      status: 'locked',
      pointsAwarded: 0,
      actualRuns: null,
      actualBucket: null,
    });
    return res.status(201).json(toPublic(pred));
  } catch (e) {
    if (e?.code === 11000) return res.status(409).json({ detail: 'You have already made a prediction for this over.' });
    next(e);
  }
});

router.get('/:id/predictions/me', requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const items = await Prediction.find({ matchId: id, userId: req.user._id }).sort({ innings: 1, over: 1 }).lean();
    res.json({ predictions: items.map(toPublic) });
  } catch (e) { next(e); }
});

router.get('/:id/leaderboard', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (id === 'demo') await ensureDemoMatch();
    const rows = await Prediction.aggregate([
      { $match: { matchId: id } },
      {
        $group: {
          _id: '$userId',
          name: { $last: '$userName' },
          points: { $sum: '$pointsAwarded' },
          predictions: { $sum: 1 },
          exact: { $sum: { $cond: [{ $eq: ['$pointsAwarded', 10] }, 1, 0] } },
          adjacent: { $sum: { $cond: [{ $eq: ['$pointsAwarded', 3] }, 1, 0] } },
          scored: { $sum: { $cond: [{ $eq: ['$status', 'scored'] }, 1, 0] } },
        },
      },
      { $sort: { points: -1, exact: -1, predictions: -1, _id: 1 } },
    ]);

    const users = await User.find({ _id: { $in: rows.map(r => r._id) } }).lean();
    const userMap = new Map(users.map(u => [String(u._id), u]));

    const result = rows.map((r, index) => {
      const u = userMap.get(String(r._id));
      const scored = r.scored || 0;
      const correct = (r.exact || 0) + (r.adjacent || 0);
      return {
        rank: index + 1,
        userId: String(r._id),
        name: u?.name || r.name || 'Fan',
        avatar: u?.avatar || null,
        points: r.points || 0,
        predictions: r.predictions || 0,
        exact: r.exact || 0,
        adjacent: r.adjacent || 0,
        accuracy: scored ? Number(((correct / scored) * 100).toFixed(1)) : 0,
      };
    });
    res.json(result);
  } catch (e) { next(e); }
});

export default router;
