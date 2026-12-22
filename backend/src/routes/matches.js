import express from 'express';
import { Match } from '../models/Match.js';
import { Delivery } from '../models/Delivery.js';
import { ensureDemoMatch, generateNextBall } from '../services/simulator.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { broadcast } from '../services/ws.js';
import { generateAiCommentary } from '../services/ai.js';

const router = express.Router();

function matchPublic(m) {
  return {
    matchId: m.matchId,
    format: m.format || 'T20',
    status: m.status,
    isDemo: !!m.isDemo,
    venue: m.venue || '',
    startTime: m.startTime,
    teamA: m.teamA,
    teamB: m.teamB,
    innings: m.innings || 1,
    battingTeam: m.battingTeam,
    bowlingTeam: m.bowlingTeam,
    score: m.score || {},
    oversLimit: m.oversLimit || 20,
    currentOver: m.currentOver || 0,
    currentBallInOver: m.currentBallInOver || 0,
    target: m.target ?? null,
    result: m.result ?? null,
    series: m.series || 'Krikbuzz Live Series',
  };
}

const SAMPLE_MATCHES = [
  {
    matchId: 'upcoming-1', format: 'ODI', status: 'upcoming', isDemo: false,
    venue: 'Eden Gardens, Kolkata', startTime: new Date(Date.now() + 86400000),
    teamA: { name: 'India', shortName: 'IND', color: '#1e40af', logo: 'https://flagcdn.com/w80/in.png' },
    teamB: { name: 'England', shortName: 'ENG', color: '#0f766e', logo: 'https://flagcdn.com/w80/gb-eng.png' },
    innings: 1, battingTeam: 'IND', bowlingTeam: 'ENG',
    score: { IND: { runs: 0, wickets: 0, overs: '0.0', runRate: 0 }, ENG: { runs: 0, wickets: 0, overs: '0.0', runRate: 0 } },
    oversLimit: 50, series: 'International ODI Series'
  },
  {
    matchId: 'completed-1', format: 'T20', status: 'completed', isDemo: false,
    venue: 'Wankhede Stadium, Mumbai', startTime: new Date(Date.now() - 86400000),
    teamA: { name: 'South Africa', shortName: 'SA', color: '#166534', logo: 'https://flagcdn.com/w80/za.png' },
    teamB: { name: 'New Zealand', shortName: 'NZ', color: '#111827', logo: 'https://flagcdn.com/w80/nz.png' },
    innings: 2, battingTeam: 'NZ', bowlingTeam: 'SA',
    score: { SA: { runs: 182, wickets: 6, overs: '20.0', runRate: 9.1 }, NZ: { runs: 176, wickets: 8, overs: '20.0', runRate: 8.8 } },
    oversLimit: 20, result: 'SA won by 6 runs', series: 'T20 Showcase (Sample Result)'
  }
];

router.get('/', async (req, res) => {
  await ensureDemoMatch();
  const docs = await Match.find({}).sort({ startTime: -1 }).lean();
  const list = docs.map(matchPublic);
  const ids = new Set(list.map(m => m.matchId));
  for (const s of SAMPLE_MATCHES) if (!ids.has(s.matchId)) list.push(s);
  res.json(list);
});

router.get('/:id', async (req, res) => {
  const { id } = req.params;
  let m = null;
  if (id === 'demo') m = await ensureDemoMatch();
  else m = await Match.findOne({ matchId: id }).lean();
  if (!m) {
    const sample = SAMPLE_MATCHES.find(s => s.matchId === id);
    if (sample) return res.json(sample);
    return res.status(404).json({ detail: 'Match not found' });
  }
  res.json(matchPublic(m));
});

router.get('/:id/balls', async (req, res) => {
  const { id } = req.params;
  const since = Math.max(0, Number(req.query.since || 0));
  if (id === 'demo') await ensureDemoMatch();
  const balls = await Delivery.find({ matchId: id, seq: { $gt: since } }).sort({ seq: 1 }).lean();
  res.json({ balls: balls.map(b => ({ ...b, type: 'ball' })) });
});

router.get('/:id/scorecard', async (req, res) => {
  const { id } = req.params;
  const match = id === 'demo' ? await ensureDemoMatch() : await Match.findOne({ matchId: id }).lean();
  if (!match && !SAMPLE_MATCHES.find(s => s.matchId === id)) return res.status(404).json({ detail: 'Match not found' });
  const balls = await Delivery.find({ matchId: id }).sort({ seq: 1 }).lean();

  function buildInnings(inningsNum) {
    const innBalls = balls.filter(b => b.innings === inningsNum);
    if (!innBalls.length) return null;
    const battingTeam = innBalls[0].battingTeam;
    const bowlingTeam = innBalls[0].bowlingTeam;
    const batters = {};
    const bowlers = {};
    const extras = { wides: 0, noballs: 0, byes: 0, legbyes: 0, total: 0 };
    const fallOfWickets = [];
    let runs = 0, wickets = 0, legalBalls = 0;
    for (const b of innBalls) {
      const bat = batters[b.striker] || (batters[b.striker] = { name: b.striker, runs: 0, balls: 0, fours: 0, sixes: 0, out: false, dismissal: 'not out' });
      bat.runs += b.runsOffBat || 0;
      if (b.extraType !== 'wide') bat.balls += 1;
      if (b.runsOffBat === 4) bat.fours += 1;
      if (b.runsOffBat === 6) bat.sixes += 1;

      const bw = bowlers[b.bowler] || (bowlers[b.bowler] = { name: b.bowler, balls: 0, runs: 0, wickets: 0 });
      if (b.extraType !== 'wide' && b.extraType !== 'noball') { bw.balls += 1; legalBalls += 1; }
      bw.runs += b.totalRuns || 0;
      if (b.extraType === 'wide') { extras.wides += b.extras || 0; extras.total += b.extras || 0; }
      if (b.extraType === 'noball') { extras.noballs += b.extras || 0; extras.total += b.extras || 0; }
      if (b.extraType === 'bye') { extras.byes += b.extras || 0; extras.total += b.extras || 0; }
      if (b.extraType === 'legbye') { extras.legbyes += b.extras || 0; extras.total += b.extras || 0; }

      runs += b.totalRuns || 0;
      if (b.isWicket) {
        wickets += 1; bat.out = true; bat.dismissal = b.dismissal || 'out'; bw.wickets += 1;
        fallOfWickets.push({ score: runs, wickets, batter: b.striker, over: `${b.over}.${b.ball}` });
      }
    }
    return {
      innings: inningsNum, battingTeam, bowlingTeam, runs, wickets,
      overs: `${Math.floor(legalBalls/6)}.${legalBalls%6}`,
      runRate: legalBalls ? Number(((runs/legalBalls)*6).toFixed(2)) : 0,
      batters: Object.values(batters).map(b => ({ ...b, strikeRate: b.balls ? Number(((b.runs/b.balls)*100).toFixed(2)) : 0 })),
      bowlers: Object.values(bowlers).map(bw => ({ ...bw, overs: `${Math.floor(bw.balls/6)}.${bw.balls%6}`, economy: bw.balls ? Number((bw.runs/(bw.balls/6)).toFixed(2)) : 0 })),
      extras, fallOfWickets,
    };
  }

  res.json({ matchId: id, innings: [buildInnings(1), buildInnings(2)].filter(Boolean), match: match ? matchPublic(match) : null });
});

router.post('/:id/simulate', requireAuth, requireAdmin, async (req, res) => {
  const { id } = req.params;
  let match = id === 'demo' ? await ensureDemoMatch() : await Match.findOne({ matchId: id });
  if (!match) return res.status(404).json({ detail: 'Match not found' });
  const ball = await generateNextBall(match);
  if (!ball || ball.reset) return res.json({ ok: true, message: 'No ball generated (match completed/reset).' });
  broadcast(id, { ...ball, type: 'ball' });
  // async AI commentary (non-blocking)
  (async () => {
    try {
      const fresh = await Match.findOne({ matchId: id }).lean();
      const ai = await generateAiCommentary(ball, fresh || match);
      await Delivery.updateOne({ matchId: id, seq: ball.seq }, { $set: { aiCommentary: ai } });
      broadcast(id, { type: 'ai_commentary', matchId: id, seq: ball.seq, aiCommentary: ai });
    } catch (e) { console.error('[ai-commentary]', e.message); }
  })();
  res.json({ ok: true, ball });
});

export default router;
