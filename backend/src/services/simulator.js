import { Match } from '../models/Match.js';
import { Delivery } from '../models/Delivery.js';
import { Prediction } from '../models/Prediction.js';
import { User } from '../models/User.js';
import { ChatMessage } from '../models/ChatMessage.js';
import { InningsSummary } from '../models/InningsSummary.js';
import { config } from '../config.js';

export const DEMO_TEAMS = {
  teamA: { name: 'India', shortName: 'IND', color: '#1c7c54', logo: '/teams/ind.svg' },
  teamB: { name: 'Australia', shortName: 'AUS', color: '#ffd447', logo: '/teams/aus.svg' },
};

export const PLAYERS = {
  IND: {
    batters: [
      'Rohit Sharma', 'Shubman Gill', 'Virat Kohli', 'Suryakumar Yadav',
      'Rishabh Pant', 'Hardik Pandya', 'Ravindra Jadeja', 'Axar Patel',
      'KL Rahul', 'Washington Sundar', 'Rinku Singh',
    ],
    bowlers: ['Jasprit Bumrah', 'Mohammed Siraj', 'Kuldeep Yadav', 'Arshdeep Singh'],
  },
  AUS: {
    batters: [
      'Travis Head', 'David Warner', 'Mitchell Marsh', 'Steve Smith',
      'Glenn Maxwell', 'Marcus Stoinis', 'Tim David', 'Matthew Wade',
      'Cameron Green', 'Alex Carey', 'Nathan Ellis',
    ],
    bowlers: ['Mitchell Starc', 'Pat Cummins', 'Josh Hazlewood', 'Adam Zampa'],
  },
};

export const BUCKETS = ['0-5', '6-10', '11+'];

export function bucketForRuns(runs) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

export function pointsForPrediction(predicted, actualBucket) {
  if (predicted === actualBucket) return 10;
  const diff = Math.abs(BUCKETS.indexOf(predicted) - BUCKETS.indexOf(actualBucket));
  return diff === 1 ? 3 : 0;
}

function initialScore() {
  return {
    IND: { runs: 0, wickets: 0, overs: '0.0', runRate: 0 },
    AUS: { runs: 0, wickets: 0, overs: '0.0', runRate: 0 },
  };
}

function initialFields() {
  return {
    innings: 1,
    status: 'live',
    battingTeam: 'IND',
    bowlingTeam: 'AUS',
    target: null,
    result: null,
    currentOver: 0,
    currentBallInOver: 0,
    striker: PLAYERS.IND.batters[0],
    nonStriker: PLAYERS.IND.batters[1],
    bowler: PLAYERS.AUS.bowlers[0],
    nextBatterIndex: 2,
    bowlerIndex: 0,
  };
}

export async function ensureDemoMatch() {
  let match = await Match.findOne({ matchId: config.demoMatchId });
  if (match) return match;
  try {
    match = await Match.create({
      matchId: config.demoMatchId,
      format: 'T20',
      isDemo: true,
      venue: 'Krikbuzz Arena, Mumbai',
      startTime: new Date(),
      teamA: DEMO_TEAMS.teamA,
      teamB: DEMO_TEAMS.teamB,
      oversLimit: 20,
      score: initialScore(),
      lastSeq: 0,
      cycle: 0,
      series: 'Krikbuzz Live Demo Series',
      ...initialFields(),
    });
    return match;
  } catch (e) {
    // Another instance may have created it at the same moment.
    if (e?.code === 11000) return Match.findOne({ matchId: config.demoMatchId });
    throw e;
  }
}

/**
 * Reset the demo match in place. Seq never goes back. Old deliveries,
 * predictions, chat and summaries are removed so the new loop starts clean.
 */
export async function resetDemoMatch(matchArg = null) {
  const matchId = config.demoMatchId;
  let match = matchArg || await Match.findOne({ matchId });
  if (!match) match = await ensureDemoMatch();
  const lastDelivery = await Delivery.findOne({ matchId }).sort({ seq: -1 }).lean();
  const oldLastSeq = Math.max(Number(match.lastSeq || 0), Number(lastDelivery?.seq || 0));
  await Promise.all([
    Delivery.deleteMany({ matchId }),
    Prediction.deleteMany({ matchId }),
    ChatMessage.deleteMany({ matchId }),
    InningsSummary.deleteMany({ matchId }),
  ]);
  const resetAt = new Date();
  Object.assign(match, initialFields(), {
    score: initialScore(),
    lastSeq: oldLastSeq,
    cycle: Number(match.cycle || 0) + 1,
    lastResetAt: resetAt,
  });
  match.markModified('score');
  await match.save();
  return { match, oldLastSeq, resetAt };
}

function isLegal(extraType) {
  return extraType !== 'wide' && extraType !== 'noball';
}

function oversStr(legalBalls) {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

function runRate(runs, legalBalls) {
  return legalBalls === 0 ? 0 : Number(((runs / legalBalls) * 6).toFixed(2));
}

function pickOutcome(wickets) {
  const r = Math.random();
  if (r < 0.055 && wickets < 10) {
    return {
      isWicket: true, runsOffBat: 0, extras: 0, extraType: null,
      wicketType: ['caught', 'bowled', 'lbw', 'caught behind', 'run out'][Math.floor(Math.random() * 5)],
    };
  }
  if (r < 0.105) {
    const wide = Math.random() < 0.6;
    return { isWicket: false, runsOffBat: 0, extras: 1, extraType: wide ? 'wide' : 'noball', wicketType: null };
  }
  const runs = [0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 4, 4, 4, 6][Math.floor(Math.random() * 14)];
  return { isWicket: false, runsOffBat: runs, extras: 0, extraType: null, wicketType: null };
}

function makeCommentary(ball) {
  if (ball.isWicket) return `WICKET! ${ball.striker} is out (${ball.wicketType}). ${ball.bowler} strikes.`;
  if (ball.extraType === 'wide') return `Wide from ${ball.bowler}. Extra run to ${ball.battingTeam}.`;
  if (ball.extraType === 'noball') return `No ball! ${ball.bowler} oversteps. Free hit coming up.`;
  if (ball.runsOffBat === 6) return `SIX! ${ball.striker} launches ${ball.bowler} into the stands!`;
  if (ball.runsOffBat === 4) return `FOUR! ${ball.striker} times it beautifully for four.`;
  if (ball.runsOffBat === 0) return `Dot ball. ${ball.bowler} keeps it tight to ${ball.striker}.`;
  return `${ball.runsOffBat} run(s). ${ball.striker} works it away.`;
}

export async function scorePredictions(matchId, innings, over) {
  const balls = await Delivery.find({ matchId, innings, over }).lean();
  if (!balls.length) return 0;
  const actualRuns = balls.reduce((s, b) => s + (b.totalRuns || 0), 0);
  const actualBucket = bucketForRuns(actualRuns);
  const preds = await Prediction.find({ matchId, innings, over, status: 'locked' });
  for (const p of preds) {
    const points = pointsForPrediction(p.bucket, actualBucket);
    p.status = 'scored';
    p.pointsAwarded = points;
    p.actualRuns = actualRuns;
    p.actualBucket = actualBucket;
    await p.save();
    if (points > 0) await User.updateOne({ _id: p.userId }, { $inc: { points } });
  }
  return preds.length;
}

async function endInningsOrMatch(match) {
  const innings = match.innings;
  const batting = match.battingTeam;
  const bowling = match.bowlingTeam;
  const score = match.score || {};
  const batScore = score[batting] || { runs: 0, wickets: 0 };

  if (innings === 1) {
    const target = (batScore.runs || 0) + 1;
    const newBat = bowling;
    const newBowl = batting;
    const batters = (PLAYERS[newBat] || PLAYERS.IND).batters;
    const bowlers = (PLAYERS[newBowl] || PLAYERS.AUS).bowlers;
    match.innings = 2;
    match.battingTeam = newBat;
    match.bowlingTeam = newBowl;
    match.target = target;
    match.striker = batters[0];
    match.nonStriker = batters[1];
    match.nextBatterIndex = 2;
    match.bowler = bowlers[0];
    match.bowlerIndex = 0;
    match.currentOver = 0;
    match.currentBallInOver = 0;
    match.status = 'live';
    if (!match.score[newBat]) match.score[newBat] = { runs: 0, wickets: 0, overs: '0.0', runRate: 0 };
    match.markModified('score');
    await match.save();
    return { inningsEnded: 1, matchEnded: false };
  }

  const a = match.teamA.shortName;
  const b = match.teamB.shortName;
  const ra = match.score?.[a]?.runs || 0;
  const rb = match.score?.[b]?.runs || 0;
  let result = 'Match tied';
  if (ra > rb) result = `${a} won by ${ra - rb} runs`;
  if (rb > ra) {
    const wktsLeft = Math.max(1, 10 - (match.score?.[b]?.wickets || 0));
    result = `${b} won by ${wktsLeft} wickets`;
  }
  match.status = 'completed';
  match.result = result;
  await match.save();
  return { inningsEnded: 2, matchEnded: true };
}

function inningsIsOver(match, legalBalls, wickets, runs) {
  if (wickets >= 10) return true;
  if (legalBalls >= (match.oversLimit || 20) * 6) return true;
  if (match.innings === 2 && match.target != null && runs >= match.target) return true;
  return false;
}

/**
 * Generate the next ball. It never leaves a tick empty:
 * - If a demo match is completed, it resets in place and generates ball 1.
 * - If the current innings has ended, it moves to the next innings (or resets)
 *   and still generates the next ball.
 */
export async function generateNextBall(matchArg, { allowReset = false, onReset = null } = {}) {
  let match = matchArg;
  if (!match) return null;

  if (match.status === 'completed') {
    if (!allowReset) return null;
    const info = await resetDemoMatch(match);
    match = info.match;
    if (onReset) onReset(info);
  }

  // Normalise any pending innings transition before generating the next ball.
  for (let guard = 0; guard < 3; guard++) {
    const innBalls = await Delivery.find({ matchId: match.matchId, innings: match.innings }).lean();
    const legalBalls = innBalls.filter(b => isLegal(b.extraType)).length;
    const sc = match.score?.[match.battingTeam] || {};
    if (!inningsIsOver(match, legalBalls, sc.wickets || 0, sc.runs || 0)) break;
    const end = await endInningsOrMatch(match);
    if (end.matchEnded) {
      if (!allowReset) return null;
      const info = await resetDemoMatch(match);
      match = info.match;
      if (onReset) onReset(info);
    }
  }

  const matchId = match.matchId;
  const innings = match.innings;
  const batting = match.battingTeam;
  const bowling = match.bowlingTeam;
  const batters = (PLAYERS[batting] || PLAYERS.IND).batters;
  const bowlers = (PLAYERS[bowling] || PLAYERS.AUS).bowlers;

  const innBalls = await Delivery.find({ matchId, innings }).lean();
  const legalBallsSoFar = innBalls.filter(b => isLegal(b.extraType)).length;
  const score = match.score?.[batting] || { runs: 0, wickets: 0, overs: '0.0', runRate: 0 };
  const wickets = score.wickets || 0;

  if (legalBallsSoFar >= (match.oversLimit || 20) * 6 || wickets >= 10) {
    return null;
  }

  const seq = Number(match.lastSeq || 0) + 1;
  const overIndex = Math.floor(legalBallsSoFar / 6);
  const ballInOver = (legalBallsSoFar % 6) + 1;

  let outcome = pickOutcome(wickets);

  const striker = match.striker || batters[0];
  const nonStriker = match.nonStriker || batters[1];
  const bowler = match.bowler || bowlers[0];
  const totalRuns = (outcome.runsOffBat || 0) + (outcome.extras || 0);
  const legal = isLegal(outcome.extraType);

  const newRuns = (score.runs || 0) + totalRuns;
  const newWickets = (score.wickets || 0) + (outcome.isWicket ? 1 : 0);
  const newLegalBalls = legalBallsSoFar + (legal ? 1 : 0);
  const newOvers = oversStr(newLegalBalls);
  const newRR = runRate(newRuns, newLegalBalls);

  const ballDoc = {
    type: 'ball',
    matchId, seq, innings,
    over: overIndex,
    ball: ballInOver,
    battingTeam: batting,
    bowlingTeam: bowling,
    striker, nonStriker, bowler,
    runsOffBat: outcome.runsOffBat,
    extras: outcome.extras,
    extraType: outcome.extraType,
    totalRuns,
    isWicket: outcome.isWicket,
    wicketType: outcome.wicketType,
    dismissal: outcome.isWicket ? `${striker} ${outcome.wicketType}` : null,
    commentary: '',
    aiCommentary: null,
    timestamp: new Date(),
    scoreAfter: {
      runs: newRuns, wickets: newWickets, overs: newOvers, runRate: newRR,
      battingTeam: batting, innings,
    },
    milestone: null,
  };
  ballDoc.commentary = makeCommentary(ballDoc);

  if (ballDoc.isWicket) {
    ballDoc.milestone = {
      type: 'wicket', title: 'WICKET!',
      message: `${striker} is out. ${batting} ${newRuns}/${newWickets}`, player: striker,
    };
  } else {
    const prevRuns = innBalls.filter(b => b.striker === striker).reduce((s, b) => s + (b.runsOffBat || 0), 0);
    const post = prevRuns + (ballDoc.runsOffBat || 0);
    if (prevRuns < 50 && post >= 50) ballDoc.milestone = { type: 'fifty', title: 'FIFTY!', message: `${striker} reaches 50!`, player: striker };
    if (prevRuns < 100 && post >= 100) ballDoc.milestone = { type: 'hundred', title: 'HUNDRED!', message: `${striker} reaches 100!`, player: striker };
  }

  await Delivery.create(ballDoc);

  let nextStriker = striker;
  let nextNonStriker = nonStriker;
  let nextBatterIndex = match.nextBatterIndex || 2;
  let bowlerIndex = match.bowlerIndex || 0;

  if (ballDoc.isWicket) {
    if (nextBatterIndex < batters.length) {
      nextStriker = batters[nextBatterIndex];
      nextBatterIndex += 1;
    } else {
      nextStriker = null;
    }
  } else if ((ballDoc.runsOffBat || 0) % 2 === 1) {
    [nextStriker, nextNonStriker] = [nextNonStriker, nextStriker];
  }

  let overCompleted = false;
  if (legal && newLegalBalls % 6 === 0) {
    overCompleted = true;
    [nextStriker, nextNonStriker] = [nextNonStriker, nextStriker];
    bowlerIndex = (bowlerIndex + 1) % bowlers.length;
  }

  match.score = {
    ...(match.score || {}),
    [batting]: { runs: newRuns, wickets: newWickets, overs: newOvers, runRate: newRR },
  };
  if (!match.score[bowling]) match.score[bowling] = { runs: 0, wickets: 0, overs: '0.0', runRate: 0 };
  match.markModified('score');
  match.striker = nextStriker;
  match.nonStriker = nextNonStriker;
  match.bowler = bowlers[bowlerIndex];
  match.nextBatterIndex = nextBatterIndex;
  match.bowlerIndex = bowlerIndex;
  match.currentOver = Math.floor(newLegalBalls / 6);
  match.currentBallInOver = newLegalBalls % 6;
  match.lastSeq = seq;
  await match.save();

  if (overCompleted) {
    await scorePredictions(matchId, innings, overIndex);
  }

  const allOut = newWickets >= 10 || (ballDoc.isWicket && nextStriker === null);
  const oversDone = newLegalBalls >= (match.oversLimit || 20) * 6;
  const chaseDone = match.innings === 2 && match.target != null && newRuns >= match.target;
  if (allOut || oversDone || chaseDone) {
    await endInningsOrMatch(match);
  }

  return ballDoc;
}
