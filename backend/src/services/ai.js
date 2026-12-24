import { config } from '../config.js';

const BAD_WORDS = ['fuck', 'shit', 'bitch', 'asshole', 'bastard', 'slut', 'idiot', 'kill yourself', 'stfu'];
const REFUSAL = "I can't determine that from the available match data. Try asking about the current score, wickets, run rate, top scorer, or last over.";

function normalise(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function localModeration(text) {
  const lower = normalise(text);
  const hit = BAD_WORDS.find(w => lower.includes(w));
  if (hit) return { allowed: false, reason: 'Message blocked by moderation.' };
  return { allowed: true };
}

function geminiUrl() {
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`;
}

export function geminiAvailable() {
  return Boolean(config.geminiApiKey && config.aiEnabled);
}

async function callGemini(prompt, { maxOutputTokens = 120, timeoutMs = config.geminiTimeoutMs } = {}) {
  if (!geminiAvailable()) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(geminiUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens, temperature: 0.2 },
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim() || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function geminiModeration(text) {
  if (!geminiAvailable()) return null;
  const prompt = `You are a chat moderator for a family-friendly cricket app. Reply with only ALLOW or BLOCK.
Message: "${String(text).replace(/"/g, "'")}"`;
  const out = await callGemini(prompt, { maxOutputTokens: 5, timeoutMs: 3000 });
  if (!out) return null;
  const upper = out.toUpperCase();
  if (upper.includes('BLOCK')) return { allowed: false, reason: 'Message blocked by moderation.' };
  if (upper.includes('ALLOW')) return { allowed: true };
  return null;
}

export async function moderateMessage(text) {
  const local = localModeration(text);
  if (!local.allowed) return local;
  try {
    const g = await geminiModeration(text);
    if (g) return g;
  } catch { /* fail safe to local result */ }
  return { allowed: true };
}

export function cleanCommentaryLine(text) {
  if (!text) return '';
  const line = String(text)
    .replace(/^["'\s*-]+/, '')
    .replace(/["'\s]+$/, '')
    .split(/\r?\n/)[0]
    .trim();
  const words = line.split(/\s+/).filter(Boolean);
  return words.slice(0, 18).join(' ');
}

/**
 * Keep a short, safe Markdown answer for the Ask chat. Raw HTML and code fences
 * are removed. Line breaks, bold labels and simple lists are preserved.
 */
export function cleanMarkdownAnswer(text, maxChars = 700) {
  if (!text) return '';
  let out = String(text)
    .replace(/```[a-z]*\n?/gi, '')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .split('\n')
    .map(line => line.replace(/\s+$/, ''))
    .filter((line, i, arr) => line.trim() !== '' || (i > 0 && arr[i - 1].trim() !== ''))
    .join('\n')
    .trim();
  if (out.length > maxChars) out = `${out.slice(0, maxChars - 1).trimEnd()}…`;
  return out;
}

export async function generateAiCommentary(ball, match) {
  const fallback = ball.commentary || `Over ${ball.over}.${ball.ball}: ${ball.totalRuns} run(s).`;
  if (!geminiAvailable() || !ball) return fallback;
  const prompt = `Write ONE short cricket commentary line (max 18 words). Use only this ball data and do not invent stats.
Match: ${match?.teamA?.shortName || ball.battingTeam} vs ${match?.teamB?.shortName || ball.bowlingTeam}, innings ${ball.innings}
Ball: over ${ball.over}.${ball.ball}, bowler ${ball.bowler}, striker ${ball.striker}, non-striker ${ball.nonStriker}
Runs off bat: ${ball.runsOffBat}, extras: ${ball.extras} (${ball.extraType || 'none'}), wicket: ${ball.isWicket ? (ball.wicketType || 'yes') : 'no'}
Score after: ${ball.scoreAfter?.runs}/${ball.scoreAfter?.wickets} in ${ball.scoreAfter?.overs} overs.`;
  const out = await callGemini(prompt, { maxOutputTokens: 50 });
  const cleaned = cleanCommentaryLine(out || '');
  return cleaned || fallback;
}

function oversText(legalBalls) {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

function isLegalBall(b) {
  return b.extraType !== 'wide' && b.extraType !== 'noball';
}

/**
 * Build all Ask-the-Match facts from stored match data and deliveries only.
 */
export function computeMatchFacts(match, allBalls = []) {
  const balls = [...allBalls].sort((a, b) => a.seq - b.seq);
  const innings = Number(match?.innings || 1);
  const inningsBalls = balls.filter(b => b.innings === innings);
  const battingTeam = match?.battingTeam || inningsBalls[inningsBalls.length - 1]?.battingTeam || '';
  const bowlingTeam = match?.bowlingTeam || inningsBalls[inningsBalls.length - 1]?.bowlingTeam || '';
  const runs = inningsBalls.reduce((s, b) => s + (b.totalRuns || 0), 0);
  const wickets = inningsBalls.filter(b => b.isWicket).length;
  const legalBalls = inningsBalls.filter(isLegalBall).length;
  const runRate = legalBalls ? Number(((runs / legalBalls) * 6).toFixed(2)) : 0;
  const overs = oversText(legalBalls);

  const batterMap = {};
  const bowlerMap = {};
  for (const b of inningsBalls) {
    if (b.striker) {
      if (!batterMap[b.striker]) batterMap[b.striker] = { name: b.striker, runs: 0, balls: 0, fours: 0, sixes: 0 };
      batterMap[b.striker].runs += b.runsOffBat || 0;
      if (b.extraType !== 'wide') batterMap[b.striker].balls += 1;
      if (b.runsOffBat === 4) batterMap[b.striker].fours += 1;
      if (b.runsOffBat === 6) batterMap[b.striker].sixes += 1;
    }
    if (b.bowler) {
      if (!bowlerMap[b.bowler]) bowlerMap[b.bowler] = { name: b.bowler, balls: 0, runs: 0, wickets: 0 };
      if (isLegalBall(b)) bowlerMap[b.bowler].balls += 1;
      bowlerMap[b.bowler].runs += b.totalRuns || 0;
      if (b.isWicket) bowlerMap[b.bowler].wickets += 1;
    }
  }
  const batters = Object.values(batterMap);
  const topScorer = batters.length
    ? [...batters].sort((a, b) => b.runs - a.runs || a.name.localeCompare(b.name))[0]
    : null;
  const bowlers = Object.values(bowlerMap);
  const bestBowler = bowlers.length
    ? [...bowlers].sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)[0]
    : null;

  const overNumbers = [...new Set(inningsBalls.map(b => b.over))];
  const lastOverNumber = overNumbers.length ? Math.max(...overNumbers) : null;
  const lastOverBalls = lastOverNumber === null ? [] : inningsBalls.filter(b => b.over === lastOverNumber);
  const lastOverRuns = lastOverNumber === null ? null : lastOverBalls.reduce((s, b) => s + (b.totalRuns || 0), 0);
  const lastWicketBall = [...inningsBalls].reverse().find(b => b.isWicket) || null;

  const striker = match?.striker ?? inningsBalls[inningsBalls.length - 1]?.striker ?? null;
  const nonStriker = match?.nonStriker ?? inningsBalls[inningsBalls.length - 1]?.nonStriker ?? null;
  const bowler = match?.bowler ?? inningsBalls[inningsBalls.length - 1]?.bowler ?? null;

  const fours = inningsBalls.filter(b => b.runsOffBat === 4).length;
  const sixes = inningsBalls.filter(b => b.runsOffBat === 6).length;
  const oversLimit = Number(match?.oversLimit || 20);
  const target = match?.target ?? null;
  const runsNeeded = target != null ? Math.max(0, target - runs) : null;
  const ballsRemaining = Math.max(0, oversLimit * 6 - legalBalls);
  const requiredRunRate = target != null && ballsRemaining > 0
    ? Number(((runsNeeded / ballsRemaining) * 6).toFixed(2))
    : null;

  const teamScores = {};
  for (const team of [match?.battingTeam, match?.bowlingTeam].filter(Boolean)) {
    const tb = balls.filter(b => b.battingTeam === team);
    const r = tb.reduce((s, b) => s + (b.totalRuns || 0), 0);
    const w = tb.filter(b => b.isWicket).length;
    const lb = tb.filter(isLegalBall).length;
    teamScores[team] = { runs: r, wickets: w, overs: oversText(lb), runRate: lb ? Number(((r / lb) * 6).toFixed(2)) : 0 };
  }

  return {
    matchId: match?.matchId || '',
    status: match?.status || 'live',
    innings,
    battingTeam,
    bowlingTeam,
    runs,
    wickets,
    legalBalls,
    overs,
    runRate,
    oversLimit,
    target,
    result: match?.result ?? null,
    runsNeeded,
    ballsRemaining,
    requiredRunRate,
    topScorer,
    bestBowler,
    lastOverNumber,
    lastOverRuns,
    lastWicket: lastWicketBall ? {
      batter: lastWicketBall.striker,
      bowler: lastWicketBall.bowler,
      wicketType: lastWicketBall.wicketType,
      over: lastWicketBall.over,
      ball: lastWicketBall.ball,
      scoreAfter: lastWicketBall.scoreAfter,
    } : null,
    striker,
    nonStriker,
    bowler,
    fours,
    sixes,
    teamScores,
    recentBalls: inningsBalls.slice(-12).map(b => ({
      seq: b.seq, over: b.over, ball: b.ball, runs: b.totalRuns, wicket: !!b.isWicket,
      extraType: b.extraType || null, striker: b.striker, bowler: b.bowler,
    })),
  };
}

/**
 * Deterministic answers. Returns null when the question is not covered.
 */
export function deterministicAnswer(question, match, allBalls = []) {
  const q = String(question || '').toLowerCase().trim();
  if (!q || !match) return null;
  const facts = computeMatchFacts(match, allBalls);
  const ballsExist = facts.legalBalls > 0 || facts.runs > 0 || facts.wickets > 0;

  // Top scorer MUST come before any "score" check ("scorer" contains "score").
  if (q.includes('top scorer') || q.includes('highest scorer') || q.includes('top run') || q.includes('most runs') || q.includes('leading run')) {
    if (!facts.topScorer) return REFUSAL;
    return `${facts.topScorer.name} is the top scorer for ${facts.battingTeam} with ${facts.topScorer.runs} run(s) from ${facts.topScorer.balls} ball(s), based on stored deliveries.`;
  }

  if (q.includes('last over') || q.includes('previous over')) {
    if (facts.lastOverRuns === null) return REFUSAL;
    return `The last stored over (over ${facts.lastOverNumber + 1}) had ${facts.lastOverRuns} run(s), based on stored deliveries.`;
  }

  if (q.includes('required run rate') || q.includes('required rate')) {
    if (facts.requiredRunRate === null) return "There is no chase target yet, so I can't calculate a required run rate from the available match data.";
    return `The required run rate is ${facts.requiredRunRate}, with ${facts.runsNeeded} run(s) needed from ${facts.ballsRemaining} ball(s), based on stored deliveries.`;
  }

  if (q.includes('run rate') || q.includes('runrate')) {
    if (!ballsExist) return REFUSAL;
    return `The current run rate is ${facts.runRate} for ${facts.battingTeam} (${facts.runs} run(s) from ${facts.legalBalls} legal ball(s)), based on stored deliveries.`;
  }

  if (q.includes('target') || q.includes('how many more') || q.includes('need to win') || q.includes('chase')) {
    if (facts.target == null) return "There is no target yet. The first innings is still in progress, based on stored match data.";
    return `${facts.battingTeam} need ${facts.runsNeeded} run(s) from ${facts.ballsRemaining} ball(s) to reach the target of ${facts.target}, based on stored deliveries.`;
  }

  if (q.includes('who won') || q.includes('who wins') || q.includes('result') || q.includes('winner')) {
    if (facts.status === 'completed' && facts.result) return `The result is: ${facts.result}.`;
    return 'The match is not complete yet, so there is no result in the stored data.';
  }

  if (q.includes('top wickets') || q.includes('best bowler') || q.includes('most wickets')) {
    if (!facts.bestBowler) return REFUSAL;
    return `${facts.bestBowler.name} leads the bowling with ${facts.bestBowler.wickets} wicket(s) for ${facts.bestBowler.runs} run(s), based on stored deliveries.`;
  }

  if (q.includes('four') || q.includes('six')) {
    if (q.includes('four') && q.includes('six')) {
      return `${facts.battingTeam} have hit ${facts.fours} four(s) and ${facts.sixes} six(es) in this innings, based on stored deliveries.`;
    }
    if (q.includes('six')) return `${facts.battingTeam} have hit ${facts.sixes} six(es) in this innings, based on stored deliveries.`;
    return `${facts.battingTeam} have hit ${facts.fours} four(s) in this innings, based on stored deliveries.`;
  }

  if (q.includes('last wicket') || (q.includes('wicket') && (q.includes('who') || q.includes('when')))) {
    if (!facts.lastWicket) return "No wicket has fallen in the stored data yet.";
    return `The last wicket was ${facts.lastWicket.batter}, out ${facts.lastWicket.wicketType} to ${facts.lastWicket.bowler}, at ${facts.lastWicket.scoreAfter?.runs ?? '-'}/${facts.lastWicket.scoreAfter?.wickets ?? '-'}.`;
  }

  if (q.includes('score') || (q.includes('how many') && q.includes('runs'))) {
    if (!ballsExist) return `${facts.battingTeam} are 0/0 in 0.0 overs. No ball has been stored yet.`;
    return `The current score is ${facts.battingTeam} ${facts.runs}/${facts.wickets} in ${facts.overs} overs, based on stored deliveries.`;
  }

  if (q.includes('wicket')) {
    if (!ballsExist) return `${facts.battingTeam} have lost 0 wicket(s) so far.`;
    return `${facts.battingTeam} have lost ${facts.wickets} wicket(s) in ${facts.overs} overs, based on stored deliveries.`;
  }

  if (q.includes('how many overs') || q.includes('overs')) {
    return `${facts.battingTeam} have batted ${facts.overs} overs (${facts.legalBalls} legal balls) out of ${facts.oversLimit}, based on stored deliveries.`;
  }

  if (q.includes('who is batting') || q.includes('who are batting') || q.includes('striker') || q.includes('at the crease') || q.includes('on strike')) {
    if (facts.status !== 'live') return REFUSAL;
    if (!facts.striker && !facts.nonStriker) return REFUSAL;
    return `Current batters: ${facts.striker || 'Unknown'} (striker) and ${facts.nonStriker || 'Unknown'} (non-striker), based on stored match state.`;
  }

  if (q.includes('who is bowling') || q.includes('current bowler')) {
    if (!facts.bowler) return REFUSAL;
    return `${facts.bowler} is the current bowler, based on stored match state.`;
  }

  return null;
}

function extractNumbers(text) {
  return (String(text).match(/\d+(?:\.\d+)?/g) || []);
}

export function numbersAreGrounded(answer, sourceText) {
  const allowed = new Set(extractNumbers(sourceText));
  return extractNumbers(answer).every(n => allowed.has(n));
}

export async function answerMatchQuestion(question, match, balls = []) {
  const known = deterministicAnswer(question, match, balls);
  if (known) return known;

  const facts = computeMatchFacts(match, balls);
  if (geminiAvailable()) {
    const context = JSON.stringify(facts);
    const prompt = `You are Ask-the-Match AI for a cricket app. Answer ONLY using the match data below.
Rules:
- Use only numbers and names in DATA. Never guess or invent a number.
- If the answer is not in DATA, reply exactly: "${REFUSAL}"
- Reply in clean Markdown: one or two short paragraphs or up to three bullet points.
- Use **bold** only for short labels. Do not use headings, tables, code blocks, links or HTML.
- Keep it under 70 words so a phone can read it without scrolling.

DATA: ${context}
QUESTION: ${question}`;
    const out = await callGemini(prompt, { maxOutputTokens: 180 });
    if (out) {
      const answer = cleanMarkdownAnswer(out);
      if (answer && numbersAreGrounded(answer, `${context} ${question}`)) return answer;
    }
  }
  return REFUSAL;
}

export function buildInningsSummary(balls, innings) {
  const innBalls = [...balls].filter(b => b.innings === innings).sort((a, b) => a.seq - b.seq);
  if (!innBalls.length) return null;
  const battingTeam = innBalls[0].battingTeam;
  const bowlingTeam = innBalls[0].bowlingTeam;
  const runs = innBalls.reduce((s, b) => s + (b.totalRuns || 0), 0);
  const wickets = innBalls.filter(b => b.isWicket).length;
  const legalBalls = innBalls.filter(isLegalBall).length;
  const overs = oversText(legalBalls);

  const batterMap = {};
  const bowlerMap = {};
  for (const b of innBalls) {
    if (b.striker) {
      if (!batterMap[b.striker]) batterMap[b.striker] = { name: b.striker, runs: 0, balls: 0, fours: 0, sixes: 0 };
      batterMap[b.striker].runs += b.runsOffBat || 0;
      if (b.extraType !== 'wide') batterMap[b.striker].balls += 1;
      if (b.runsOffBat === 4) batterMap[b.striker].fours += 1;
      if (b.runsOffBat === 6) batterMap[b.striker].sixes += 1;
    }
    if (b.bowler) {
      if (!bowlerMap[b.bowler]) bowlerMap[b.bowler] = { name: b.bowler, balls: 0, runs: 0, wickets: 0 };
      if (isLegalBall(b)) bowlerMap[b.bowler].balls += 1;
      bowlerMap[b.bowler].runs += b.totalRuns || 0;
      if (b.isWicket) bowlerMap[b.bowler].wickets += 1;
    }
  }
  const batters = Object.values(batterMap);
  const bowlers = Object.values(bowlerMap);
  const topScorer = batters.length ? [...batters].sort((a, b) => b.runs - a.runs || a.name.localeCompare(b.name))[0] : null;
  const bestBowler = bowlers.length ? [...bowlers].sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)[0] : null;
  const overNumbers = [...new Set(innBalls.map(b => b.over))];
  const lastOver = overNumbers.length ? Math.max(...overNumbers) : null;
  const lastOverRuns = lastOver === null ? 0 : innBalls.filter(b => b.over === lastOver).reduce((s, b) => s + (b.totalRuns || 0), 0);
  const fours = innBalls.filter(b => b.runsOffBat === 4).length;
  const sixes = innBalls.filter(b => b.runsOffBat === 6).length;
  const wicketsList = innBalls.filter(b => b.isWicket).map(b => `${b.striker} (${b.wicketType || 'out'})`);

  const facts = {
    matchId: innBalls[0].matchId, innings, cycle: null, battingTeam, bowlingTeam,
    runs, wickets, overs, legalBalls, runRate: legalBalls ? Number(((runs / legalBalls) * 6).toFixed(2)) : 0,
    topScorer, bestBowler, lastOverNumber: lastOver, lastOverRuns, fours, sixes,
    wicketsList,
    highlightsAllowed: [] ,
  };
  const highlights = [];
  highlights.push(`${battingTeam} scored ${runs}/${wickets} in ${overs} overs.`);
  if (topScorer) highlights.push(`${topScorer.name} top-scored with ${topScorer.runs} run(s) from ${topScorer.balls} ball(s).`);
  else highlights.push(`${battingTeam} did not face a legal delivery.`);
  if (bestBowler && bestBowler.wickets > 0) highlights.push(`${bestBowler.name} took ${bestBowler.wickets} wicket(s) for ${bestBowler.runs} run(s).`);
  else if (lastOver !== null) highlights.push(`The last over (over ${lastOver + 1}) cost ${lastOverRuns} run(s).`);
  else highlights.push(`${fours} four(s) and ${sixes} six(es) were hit.`);
  while (highlights.length < 3) highlights.push(`${battingTeam} hit ${fours} four(s) and ${sixes} six(es).`);

  const summary = `${battingTeam} reached ${runs}/${wickets} in ${overs} overs against ${bowlingTeam}. ${topScorer ? `${topScorer.name} led the batting with ${topScorer.runs} run(s).` : ''}`.trim();
  facts.highlightsAllowed = highlights;
  return { summary, highlights: highlights.slice(0, 3), facts };
}

export async function enhanceInningsSummary(baseline) {
  if (!baseline || !geminiAvailable()) return null;
  const { facts, summary, highlights } = baseline;
  const allowedFacts = { ...facts };
  delete allowedFacts.highlightsAllowed;
  const context = JSON.stringify({ summary, highlights, ...allowedFacts });
  const prompt = `You are a cricket analyst. Rewrite this innings summary using ONLY the facts below. Never add a number that is not in the facts.
Return JSON only, with keys "summary" (1-2 short sentences) and "highlights" (exactly 3 short strings).
FACTS: ${context}`;
  const out = await callGemini(prompt, { maxOutputTokens: 180, timeoutMs: Math.min(config.geminiTimeoutMs, 4000) });
  if (!out) return null;
  try {
    const text = out.replace(/```json|```/gi, '').trim();
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed.summary !== 'string' || !Array.isArray(parsed.highlights) || parsed.highlights.length !== 3) return null;
    const source = `${context} ${summary} ${highlights.join(' ')}`;
    if (!numbersAreGrounded(parsed.summary, source)) return null;
    if (!parsed.highlights.every(h => typeof h === 'string' && h.length > 2 && numbersAreGrounded(h, source))) return null;
    return { summary: parsed.summary.slice(0, 500), highlights: parsed.highlights.map(h => h.slice(0, 200)) };
  } catch {
    return null;
  }
}

export { REFUSAL };
