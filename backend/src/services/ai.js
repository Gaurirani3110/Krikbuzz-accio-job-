import { config } from '../config.js';

const BAD_WORDS = ['fuck', 'shit', 'bitch', 'asshole', 'bastard', 'slut', 'idiot', 'hate', 'kill yourself'];

function localModeration(text) {
  const lower = text.toLowerCase();
  const hit = BAD_WORDS.find(w => lower.includes(w));
  if (hit) return { allowed: false, reason: 'Message blocked by moderation.' };
  return { allowed: true };
}

async function geminiModeration(text) {
  if (!config.geminiApiKey) return null;
  const prompt = `You are a chat moderator for a family-friendly cricket app. Reply with only ALLOW or BLOCK.\nMessage: "${text}"`;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${config.geminiApiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
  });
  if (!res.ok) return null;
  const data = await res.json();
  const out = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim().toUpperCase();
  if (out.includes('BLOCK')) return { allowed: false, reason: 'Message blocked by moderation.' };
  if (out.includes('ALLOW')) return { allowed: true };
  return null;
}

export async function moderateMessage(text) {
  // Always run local check (fast, deterministic)
  const local = localModeration(text);
  if (!local.allowed) return local;
  // Optional Gemini check
  try {
    const g = await geminiModeration(text);
    if (g) return g;
  } catch { /* fail open to local result */ }
  return { allowed: true };
}

export async function generateAiCommentary(ball, match) {
  const fallback = ball.commentary || `Over ${ball.over}.${ball.ball}: ${ball.totalRuns} run(s).`;
  if (!config.geminiApiKey) return fallback;
  const prompt = `Write ONE short cricket commentary line (max 18 words). Use only this data, do not invent stats.
Match: ${match.teamA?.shortName} vs ${match.teamB?.shortName}, innings ${ball.innings}
Ball: over ${ball.over}.${ball.ball}, bowler ${ball.bowler}, striker ${ball.striker}
Runs off bat: ${ball.runsOffBat}, extras: ${ball.extras} (${ball.extraType || 'none'}), wicket: ${ball.isWicket ? ball.wicketType : 'no'}
Score after: ${ball.scoreAfter?.runs}/${ball.scoreAfter?.wickets} in ${ball.scoreAfter?.overs}.`;
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${config.geminiApiKey}`;
    const res = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });
    if (!res.ok) return fallback;
    const data = await res.json();
    const out = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
    return out || fallback;
  } catch { return fallback; }
}

function computeStats(match, balls) {
  const innings = match.innings;
  const innBalls = balls.filter(b => b.innings === innings);
  const score = match.score?.[match.battingTeam] || { runs: 0, wickets: 0, overs: '0.0', runRate: 0 };
  const batterRuns = {};
  for (const b of innBalls) {
    batterRuns[b.striker] = (batterRuns[b.striker] || 0) + (b.runsOffBat || 0);
  }
  const topScorer = Object.entries(batterRuns).sort((a,b)=>b[1]-a[1])[0];
  const lastOverNum = innBalls.length ? innBalls[innBalls.length - 1].over : null;
  const lastOverRuns = lastOverNum === null ? null : innBalls.filter(b => b.over === lastOverNum).reduce((s,b)=>s + (b.totalRuns||0), 0);
  return { score, topScorer, lastOverRuns, striker: match.striker, nonStriker: match.nonStriker, innings, battingTeam: match.battingTeam };
}

export async function answerMatchQuestion(question, match, balls) {
  const stats = computeStats(match, balls);
  const q = question.toLowerCase();
  // Deterministic safe answers from stored data
  if (q.includes('run rate')) return `The current run rate is ${stats.score.runRate ?? 0} (calculated from stored deliveries).`;
  if (q.includes('score') || (q.includes('how many') && q.includes('runs'))) {
    if (q.includes('previous over') || q.includes('last over')) {
      if (stats.lastOverRuns === null) return "I can't determine the previous over runs from the available match data yet.";
      return `In the previous over (over ${ (balls.filter(b=>b.innings===stats.innings).slice(-1)[0]?.over ?? 0) + 1 }), ${stats.lastOverRuns} runs were scored based on stored deliveries.`;
    }
    return `The current score is ${stats.battingTeam} ${stats.score.runs}/${stats.score.wickets} in ${stats.score.overs} overs.`;
  }
  if (q.includes('wicket')) return `${stats.battingTeam} has lost ${stats.score.wickets} wicket(s) so far.`;
  if (q.includes('who is batting') || q.includes('striker')) return `Current batters: ${stats.striker || 'Unknown'} (striker) and ${stats.nonStriker || 'Unknown'} (non-striker), based on stored match state.`;
  if (q.includes('top scorer') || q.includes('highest')) {
    if (!stats.topScorer) return "I can't determine the top scorer from the available match data yet.";
    return `Top scorer so far (from stored deliveries): ${stats.topScorer[0]} with ${stats.topScorer[1]} run(s).`;
  }

  // Optional Gemini grounded answer
  if (config.geminiApiKey) {
    const context = JSON.stringify({
      matchId: match.matchId, status: match.status, innings: match.innings,
      battingTeam: match.battingTeam, bowlingTeam: match.bowlingTeam,
      score: match.score, striker: match.striker, nonStriker: match.nonStriker,
      recentBalls: balls.slice(-12).map(b => ({ seq: b.seq, over: b.over, ball: b.ball, r: b.totalRuns, w: b.isWicket, striker: b.striker }))
    });
    const prompt = `You are Ask-the-Match AI. Answer ONLY using the match data below. If the answer is not present, say: "I can't determine that from the available match data."\nDATA: ${context}\nQUESTION: ${question}\nAnswer in 1-2 short sentences.`;
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${config.geminiApiKey}`;
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) });
      if (res.ok) {
        const data = await res.json();
        const out = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
        if (out) return out;
      }
    } catch {}
  }

  return "I can't determine that from the available match data. Try asking about the current score, wickets, run rate, or top scorer.";
}
