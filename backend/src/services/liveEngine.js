import { config } from '../config.js';
import { Match } from '../models/Match.js';
import { Delivery } from '../models/Delivery.js';
import { InningsSummary } from '../models/InningsSummary.js';
import { ensureDemoMatch, resetDemoMatch, generateNextBall } from './simulator.js';
import { broadcast } from './ws.js';
import { generateAiCommentary, buildInningsSummary, enhanceInningsSummary, geminiAvailable } from './ai.js';
import { sendWicketPush } from './pushService.js';
import { acquireLock, releaseLock, ensureLeader, redisEnabled } from './redis.js';
import { matchPublic } from '../utils/public.js';

const queues = new Map();

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function withMatchLock(matchId, waitMs, fn) {
  const prev = queues.get(matchId) || Promise.resolve();
  let releaseCurrent;
  const current = new Promise(r => { releaseCurrent = r; });
  const tail = prev.catch(() => {}).then(() => current);
  queues.set(matchId, tail);
  await prev.catch(() => {});

  let token = 'local';
  if (redisEnabled()) {
    const deadline = Date.now() + Math.max(0, waitMs);
    while (true) {
      token = await acquireLock(`match:${matchId}`, 5000);
      if (token) break;
      if (Date.now() >= deadline) {
        releaseCurrent();
        if (queues.get(matchId) === tail) queues.delete(matchId);
        return { locked: false };
      }
      await sleep(100);
    }
  }

  try {
    return await fn();
  } finally {
    await releaseLock(`match:${matchId}`, token);
    releaseCurrent();
    if (queues.get(matchId) === tail) queues.delete(matchId);
  }
}

function scheduleCommentary(matchId, ball) {
  (async () => {
    try {
      if (!geminiAvailable()) {
        const fallback = ball.commentary || `Over ${ball.over}.${ball.ball}: ${ball.totalRuns} run(s).`;
        const upd = await Delivery.updateOne({ matchId, seq: ball.seq }, { $set: { aiCommentary: fallback } });
        if (upd.matchedCount) {
          broadcast(matchId, { type: 'ai_commentary', matchId, seq: ball.seq, aiCommentary: fallback });
        }
        return;
      }
      const fresh = await Match.findOne({ matchId }).lean();
      const ai = await generateAiCommentary(ball, fresh);
      const upd = await Delivery.updateOne({ matchId, seq: ball.seq }, { $set: { aiCommentary: ai } });
      if (upd.matchedCount) {
        broadcast(matchId, { type: 'ai_commentary', matchId, seq: ball.seq, aiCommentary: ai });
      }
    } catch (e) {
      console.error('[ai-commentary]', e.message);
    }
  })();
}

async function finalizeInningsSummary(matchId, innings, cycle) {
  try {
    const balls = await Delivery.find({ matchId, innings }).sort({ seq: 1 }).lean();
    const baseline = buildInningsSummary(balls, innings);
    if (!baseline) return;
    await InningsSummary.updateOne(
      { matchId, innings, cycle },
      {
        $set: {
          matchId, innings, cycle,
          battingTeam: baseline.facts.battingTeam,
          bowlingTeam: baseline.facts.bowlingTeam,
          summary: baseline.summary,
          highlights: baseline.highlights,
          source: 'rules',
          facts: baseline.facts,
        },
      },
      { upsert: true }
    );
    broadcast(matchId, {
      type: 'innings_summary', matchId, innings,
      summary: baseline.summary, highlights: baseline.highlights, source: 'rules',
    });

    if (!geminiAvailable()) return;
    const enhanced = await enhanceInningsSummary(baseline);
    if (!enhanced) return;
    const current = await Match.findOne({ matchId }).lean();
    if (Number(current?.cycle || 0) !== Number(cycle)) return; // reset happened
    const upd = await InningsSummary.updateOne(
      { matchId, innings, cycle },
      { $set: { summary: enhanced.summary, highlights: enhanced.highlights, source: 'gemini' } }
    );
    if (upd.matchedCount) {
      broadcast(matchId, {
        type: 'innings_summary', matchId, innings,
        summary: enhanced.summary, highlights: enhanced.highlights, source: 'gemini',
      });
    }
  } catch (e) {
    console.error('[innings-summary]', e.message);
  }
}

/**
 * Generate one ball, persist it, fan it out over WS, and schedule
 * non-blocking AI commentary, summaries and wicket push notifications.
 */
export async function runBallStep(matchId, { waitMs = 2000, allowAutoReset = true } = {}) {
  return withMatchLock(matchId, waitMs, async () => {
    let match = matchId === config.demoMatchId
      ? await ensureDemoMatch()
      : await Match.findOne({ matchId });
    if (!match) return { notFound: true };

    const before = {
      innings: match.innings,
      status: match.status,
      cycle: match.cycle || 0,
    };
    let resetInfo = null;
    const ball = await generateNextBall(match, {
      allowReset: allowAutoReset && !!match.isDemo,
      onReset: (info) => { resetInfo = info; },
    });
    if (!ball) return { noBall: true, match: matchPublic(match.toObject ? match.toObject() : match) };

    const after = await Match.findOne({ matchId }).lean();

    if (resetInfo) {
      broadcast(matchId, {
        type: 'match_reset', matchId,
        resetAt: resetInfo.resetAt, cycle: after?.cycle ?? null,
      });
      broadcast(matchId, { type: 'match_update', match: matchPublic(after) });
    }

    broadcast(matchId, { ...ball, type: 'ball' });
    broadcast(matchId, { type: 'match_update', match: matchPublic(after) });

    scheduleCommentary(matchId, ball);

    if (ball.isWicket) {
      sendWicketPush(matchId, ball).catch(e => console.error('[push]', e.message));
    }

    const inningsEnded = after && before.innings !== after.innings;
    const matchEnded = after && before.status !== 'completed' && after.status === 'completed';
    if (inningsEnded || matchEnded) {
      const endedInnings = before.innings;
      const cycle = Number(after.cycle || 0);
      finalizeInningsSummary(matchId, endedInnings, cycle);
    }

    return { ball, before, after, reset: resetInfo ? { resetAt: resetInfo.resetAt, oldLastSeq: resetInfo.oldLastSeq } : null };
  });
}

/** Admin Reset: clear demo data, keep seq, broadcast reset, and send the first ball. */
export async function resetAndRestartDemo() {
  return withMatchLock(config.demoMatchId, 3000, async () => {
    const match = await ensureDemoMatch();
    const info = await resetDemoMatch(match);
    let fresh = info.match;
    broadcast(config.demoMatchId, {
      type: 'match_reset', matchId: config.demoMatchId, resetAt: info.resetAt, manual: true, cycle: fresh.cycle,
    });
    const ball = await generateNextBall(fresh, { allowReset: false });
    const after = await Match.findOne({ matchId: config.demoMatchId }).lean();
    broadcast(config.demoMatchId, { type: 'match_update', match: matchPublic(after) });
    if (ball) {
      broadcast(config.demoMatchId, { ...ball, type: 'ball' });
      const afterBall = await Match.findOne({ matchId: config.demoMatchId }).lean();
      broadcast(config.demoMatchId, { type: 'match_update', match: matchPublic(afterBall) });
      scheduleCommentary(config.demoMatchId, ball);
      if (ball.isWicket) sendWicketPush(config.demoMatchId, ball).catch(() => {});
    }
    return { ok: true, match: matchPublic(after), ball };
  });
}

let tickInFlight = false;
let simulatorTimer = null;

export async function runDemoTick() {
  if (tickInFlight) return;
  tickInFlight = true;
  try {
    if (redisEnabled() && !(await ensureLeader('sim:leader', Math.max(7000, config.demoIntervalMs * 2)))) {
      return;
    }
    const step = await runBallStep(config.demoMatchId, { waitMs: 1200, allowAutoReset: true });
    if (step.locked) return;
  } catch (e) {
    console.error('[simulator tick]', e.message);
  } finally {
    tickInFlight = false;
  }
}

export function startSimulator({ immediate = false } = {}) {
  if (simulatorTimer) return simulatorTimer;
  if (immediate) setTimeout(() => runDemoTick(), 150);
  simulatorTimer = setInterval(runDemoTick, config.demoIntervalMs);
  return simulatorTimer;
}

export function stopSimulator() {
  if (simulatorTimer) clearInterval(simulatorTimer);
  simulatorTimer = null;
}
