import { Match } from '../models/Match.js';
import { Delivery } from '../models/Delivery.js';
import { Prediction } from '../models/Prediction.js';
import { User } from '../models/User.js';
import { config } from '../config.js';

const DEMO_TEAMS = {
  teamA: { name: 'India', shortName: 'IND', color: '#1e40af', logo: 'https://flagcdn.com/w80/in.png' },
  teamB: { name: 'Australia', shortName: 'AUS', color: '#b45309', logo: 'https://flagcdn.com/w80/au.png' },
};

const PLAYERS = {
  IND: {
    batters: ['Rohit Sharma','Shubman Gill','Virat Kohli','Suryakumar Yadav','Rishabh Pant','Hardik Pandya','Ravindra Jadeja','Axar Patel'],
    bowlers: ['Jasprit Bumrah','Mohammed Siraj','Kuldeep Yadav','Arshdeep Singh'],
  },
  AUS: {
    batters: ['Travis Head','David Warner','Mitchell Marsh','Steve Smith','Glenn Maxwell','Marcus Stoinis','Tim David','Matthew Wade'],
    bowlers: ['Mitchell Starc','Pat Cummins','Josh Hazlewood','Adam Zampa'],
  },
};

export async function ensureDemoMatch() {
  let match = await Match.findOne({ matchId: config.demoMatchId });
  if (match) return match;
  match = await Match.create({
    matchId: config.demoMatchId,
    format: 'T20',
    status: 'live',
    isDemo: true,
    venue: 'Krikbuzz Arena, Mumbai',
    startTime: new Date(),
    teamA: DEMO_TEAMS.teamA,
    teamB: DEMO_TEAMS.teamB,
    innings: 1,
    battingTeam: 'IND',
    bowlingTeam: 'AUS',
    oversLimit: 20,
    currentOver: 0,
    currentBallInOver: 0,
    score: {
      IND: { runs: 0, wickets: 0, overs: '0.0', runRate: 0 },
      AUS: { runs: 0, wickets: 0, overs: '0.0', runRate: 0 },
    },
    striker: PLAYERS.IND.batters[0],
    nonStriker: PLAYERS.IND.batters[1],
    bowler: PLAYERS.AUS.bowlers[0],
    nextBatterIndex: 2,
    bowlerIndex: 0,
    lastSeq: 0,
    series: 'Krikbuzz Live Demo Series',
  });
  return match;
}

export async function resetDemoMatch() {
  const id = config.demoMatchId;
  await Delivery.deleteMany({ matchId: id });
  await Prediction.deleteMany({ matchId: id });
  await Match.deleteOne({ matchId: id });
  // chat messages can remain or be cleared; clear for a clean demo loop
  try { const { ChatMessage } = await import('../models/ChatMessage.js'); await ChatMessage.deleteMany({ matchId: id }); } catch {}
  return ensureDemoMatch();
}

function isLegal(extraType) {
  return extraType !== 'wide' && extraType !== 'noball';
}
function oversStr(legalBalls) { return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`; }
function runRate(runs, legalBalls) { return legalBalls === 0 ? 0 : Number(((runs / legalBalls) * 6).toFixed(2)); }

function pickOutcome(wickets) {
  const r = Math.random();
  if (r < 0.05 && wickets < 9) {
    return { isWicket: true, runsOffBat: 0, extras: 0, extraType: null, wicketType: ['caught','bowled','lbw','caught behind','run out'][Math.floor(Math.random()*5)] };
  }
  if (r < 0.10) {
    const wide = Math.random() < 0.6;
    return { isWicket: false, runsOffBat: 0, extras: 1, extraType: wide ? 'wide' : 'noball', wicketType: null };
  }
  const runs = [0,0,0,1,1,1,1,2,2,3,4,4,4,6][Math.floor(Math.random()*14)];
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

async function scorePredictions(matchId, innings, over) {
  const balls = await Delivery.find({ matchId, innings, over }).lean();
  if (!balls.length) return;
  const actualRuns = balls.reduce((s,b)=>s + (b.totalRuns||0), 0);
  const actualBucket = actualRuns <= 5 ? '0-5' : actualRuns <= 10 ? '6-10' : '11+';
  const preds = await Prediction.find({ matchId, innings, over, status: 'locked' });
  for (const p of preds) {
    let points = 0;
    if (p.bucket === actualBucket) points = 10;
    else {
      const order = ['0-5','6-10','11+'];
      if (Math.abs(order.indexOf(p.bucket) - order.indexOf(actualBucket)) === 1) points = 3;
    }
    p.status = 'scored';
    p.pointsAwarded = points;
    p.actualRuns = actualRuns;
    p.actualBucket = actualBucket;
    await p.save();
    if (points > 0) await User.updateOne({ _id: p.userId }, { $inc: { points } });
  }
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
    await match.save();
  } else {
    const a = match.teamA.shortName;
    const b = match.teamB.shortName;
    const ra = match.score?.[a]?.runs || 0;
    const rb = match.score?.[b]?.runs || 0;
    let result = 'Match tied';
    if (ra > rb) result = `${a} won by ${ra - rb} runs`;
    if (rb > ra) {
      const wktsLeft = 10 - (match.score?.[b]?.wickets || 0);
      result = `${b} won by ${wktsLeft} wickets`;
    }
    match.status = 'completed';
    match.result = result;
    await match.save();
  }
}

export async function generateNextBall(match) {
  if (!match) return null;
  if (match.status === 'completed') {
    if (match.isDemo) return { reset: true };
    return null;
  }

  const matchId = match.matchId;
  const innings = match.innings;
  const batting = match.battingTeam;
  const bowling = match.bowlingTeam;
  const batters = (PLAYERS[batting] || PLAYERS.IND).batters;
  const bowlers = (PLAYERS[bowling] || PLAYERS.AUS).bowlers;

  // count legal balls for current innings from stored deliveries (source of truth)
  const innBalls = await Delivery.find({ matchId, innings }).lean();
  const legalBallsSoFar = innBalls.filter(b => isLegal(b.extraType)).length;
  const score = match.score?.[batting] || { runs: 0, wickets: 0, overs: '0.0', runRate: 0 };
  const wickets = score.wickets || 0;

  if (legalBallsSoFar >= match.oversLimit * 6 || wickets >= 10) {
    await endInningsOrMatch(match);
    return null;
  }

  const last = await Delivery.findOne({ matchId }).sort({ seq: -1 }).lean();
  const seq = (last?.seq || 0) + 1;
  const overIndex = Math.floor(legalBallsSoFar / 6);
  const ballInOver = (legalBallsSoFar % 6) + 1;

  let outcome = pickOutcome(wickets);
  if (outcome.isWicket && wickets >= 9) outcome = { isWicket:false, runsOffBat:0, extras:0, extraType:null, wicketType:null };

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
    scoreAfter: { runs: newRuns, wickets: newWickets, overs: newOvers, runRate: newRR, battingTeam: batting, innings },
    milestone: null,
  };
  ballDoc.commentary = makeCommentary(ballDoc);

  // milestone detection based on stored data context
  if (ballDoc.isWicket) ballDoc.milestone = { type: 'wicket', title: 'WICKET!', message: `${striker} is out. ${batting} ${newRuns}/${newWickets}`, player: striker };
  else {
    // detect 50/100 by batter runs including this ball
    const prevRuns = innBalls.filter(b => b.striker === striker).reduce((s,b)=>s + (b.runsOffBat||0), 0);
    const post = prevRuns + (ballDoc.runsOffBat || 0);
    if (prevRuns < 50 && post >= 50) ballDoc.milestone = { type: 'fifty', title: 'FIFTY!', message: `${striker} reaches 50!`, player: striker };
    if (prevRuns < 100 && post >= 100) ballDoc.milestone = { type: 'hundred', title: 'HUNDRED!', message: `${striker} reaches 100!`, player: striker };
  }

  await Delivery.create(ballDoc);

  // update match state
  let nextStriker = striker;
  let nextNonStriker = nonStriker;
  let nextBatterIndex = match.nextBatterIndex || 2;
  let bowlerIndex = match.bowlerIndex || 0;

  if (ballDoc.isWicket) {
    if (nextBatterIndex < batters.length) { nextStriker = batters[nextBatterIndex]; nextBatterIndex++; }
  } else {
    const odd = (ballDoc.runsOffBat || 0) % 2 === 1;
    if (odd) [nextStriker, nextNonStriker] = [nextNonStriker, nextStriker];
  }

  let overCompleted = false;
  if (legal && newLegalBalls % 6 === 0) {
    overCompleted = true;
    [nextStriker, nextNonStriker] = [nextNonStriker, nextStriker];
    bowlerIndex = (bowlerIndex + 1) % bowlers.length;
  }

  match.score = { ...(match.score || {}), [batting]: { runs: newRuns, wickets: newWickets, overs: newOvers, runRate: newRR } };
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

  // chase/innings end
  const refreshed = await Match.findOne({ matchId });
  const target = refreshed.target;
  const chaseDone = innings === 2 && target && newRuns >= target;
  if (chaseDone || newWickets >= 10 || newLegalBalls >= match.oversLimit * 6) {
    await endInningsOrMatch(await Match.findOne({ matchId }));
  }

  return ballDoc;
}
