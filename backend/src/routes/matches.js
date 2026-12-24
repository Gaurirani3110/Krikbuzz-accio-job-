import express from 'express';
import { Match } from '../models/Match.js';
import { Delivery } from '../models/Delivery.js';
import { InningsSummary } from '../models/InningsSummary.js';
import { ensureDemoMatch } from '../services/simulator.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { runBallStep, resetAndRestartDemo } from '../services/liveEngine.js';
import { matchPublic, ballPublic } from '../utils/public.js';
import { buildScorecard } from '../services/scorecard.js';

const router = express.Router();

export const SAMPLE_MATCHES = [
  {
    matchId: 'upcoming-1', format: 'ODI', status: 'upcoming', isDemo: false,
    venue: 'Eden Gardens, Kolkata', startTime: new Date(Date.now() + 86400000),
    teamA: { name: 'India', shortName: 'IND', color: '#1c7c54', logo: '/teams/ind.svg' },
    teamB: { name: 'England', shortName: 'ENG', color: '#9b2915', logo: '/teams/eng.svg' },
    innings: 1, battingTeam: 'IND', bowlingTeam: 'ENG',
    score: { IND: { runs: 0, wickets: 0, overs: '0.0', runRate: 0 }, ENG: { runs: 0, wickets: 0, overs: '0.0', runRate: 0 } },
    oversLimit: 50, series: 'International ODI Series',
    currentOver: 0, currentBallInOver: 0, nextOver: null, predictionsOpen: false, lastSeq: 0,
    target: null, result: null,
  },
  {
    matchId: 'completed-1', format: 'T20', status: 'completed', isDemo: false,
    venue: 'Wankhede Stadium, Mumbai', startTime: new Date(Date.now() - 86400000),
    teamA: { name: 'South Africa', shortName: 'SA', color: '#1c7c54', logo: '/teams/sa.svg' },
    teamB: { name: 'New Zealand', shortName: 'NZ', color: '#212738', logo: '/teams/nz.svg' },
    innings: 2, battingTeam: 'NZ', bowlingTeam: 'SA',
    score: { SA: { runs: 182, wickets: 6, overs: '20.0', runRate: 9.1 }, NZ: { runs: 176, wickets: 8, overs: '20.0', runRate: 8.8 } },
    oversLimit: 20, result: 'SA won by 6 runs', series: 'T20 Showcase (Sample Result)',
    currentOver: 20, currentBallInOver: 0, nextOver: null, predictionsOpen: false, lastSeq: 0,
    target: 183,
  },
];

async function resolveMatch(id, { ensure = true } = {}) {
  if (id === 'demo') return ensure ? ensureDemoMatch() : await Match.findOne({ matchId: id });
  const doc = await Match.findOne({ matchId: id });
  if (doc) return doc;
  const sample = SAMPLE_MATCHES.find(s => s.matchId === id);
  return sample || null;
}

router.get('/', async (req, res, next) => {
  try {
    await ensureDemoMatch();
    const docs = await Match.find({}).lean();
    const list = docs.map(matchPublic);
    const ids = new Set(list.map(m => m.matchId));
    for (const s of SAMPLE_MATCHES) if (!ids.has(s.matchId)) list.push(s);
    const order = m => (m.matchId === 'demo' ? 0 : 2) + (m.status === 'live' ? 0 : m.status === 'upcoming' ? 0.4 : 0.8);
    list.sort((a, b) => order(a) - order(b) || new Date(b.startTime) - new Date(a.startTime));
    res.json(list);
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const m = await resolveMatch(id);
    if (!m) return res.status(404).json({ detail: 'Match not found' });
    res.json(m.toObject ? matchPublic(m.toObject()) : m);
  } catch (e) { next(e); }
});

router.get('/:id/balls', async (req, res, next) => {
  try {
    const { id } = req.params;
    const raw = req.query.since;
    const parsed = Number(raw);
    const since = raw === undefined || raw === '' || !Number.isFinite(parsed) || parsed < 0 ? 0 : Math.floor(parsed);
    if (id === 'demo') await ensureDemoMatch();
    const balls = await Delivery.find({ matchId: id, seq: { $gt: since } }).sort({ seq: 1 }).lean();
    res.json({ balls: balls.map(ballPublic) });
  } catch (e) { next(e); }
});

router.get('/:id/scorecard', async (req, res, next) => {
  try {
    const { id } = req.params;
    const match = await resolveMatch(id, { ensure: false });
    const sample = SAMPLE_MATCHES.find(s => s.matchId === id);
    if (!match && !sample) return res.status(404).json({ detail: 'Match not found' });
    const balls = await Delivery.find({ matchId: id }).sort({ seq: 1 }).lean();
    const publicMatch = match ? matchPublic(match.toObject ? match.toObject() : match) : sample;
    res.json({
      matchId: id,
      innings: buildScorecard(balls, publicMatch),
      match: publicMatch || null,
    });
  } catch (e) { next(e); }
});

router.get('/:id/summary', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (id === 'demo') await ensureDemoMatch();
    const docs = await InningsSummary.find({ matchId: id }).sort({ createdAt: 1 }).lean();
    res.json({
      summaries: docs.map(d => ({
        id: String(d._id), matchId: d.matchId, innings: d.innings, cycle: d.cycle,
        battingTeam: d.battingTeam, bowlingTeam: d.bowlingTeam,
        summary: d.summary, highlights: d.highlights, source: d.source, createdAt: d.createdAt,
      })),
    });
  } catch (e) { next(e); }
});

router.post('/:id/simulate', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (id !== 'demo') {
      const m = await Match.findOne({ matchId: id });
      if (!m) return res.status(404).json({ detail: 'Match not found' });
    }
    const step = await runBallStep(id, { waitMs: 2500, allowAutoReset: false });
    if (step.notFound) return res.status(404).json({ detail: 'Match not found' });
    if (step.locked) return res.status(409).json({ detail: 'Simulator busy. Try again.' });
    if (step.noBall) return res.json({ ok: true, message: 'No ball generated (match completed).', ball: null });
    res.json({ ok: true, ball: step.ball });
  } catch (e) { next(e); }
});

router.post('/:id/reset', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    if (req.params.id !== 'demo') return res.status(400).json({ detail: 'Reset is only available for the demo match.' });
    const result = await resetAndRestartDemo();
    res.json({ ok: true, match: result.match, ball: result.ball });
  } catch (e) { next(e); }
});

export default router;
