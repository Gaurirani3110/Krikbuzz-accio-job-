export function toPublicUser(u) {
  return {
    id: String(u._id),
    email: u.email,
    name: u.name,
    role: u.role,
    points: u.points || 0,
    avatar: u.avatar || null,
  };
}

export function nextOverFor(match) {
  if (!match || match.status !== 'live') return null;
  const currentOver = Number(match.currentOver || 0);
  const ballInOver = Number(match.currentBallInOver || 0);
  const nextOver = currentOver + (ballInOver > 0 ? 1 : 0);
  const limit = Number(match.oversLimit || 20);
  return nextOver < limit ? nextOver : null;
}

export function matchPublic(m) {
  if (!m) return null;
  const nextOver = nextOverFor(m);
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
    nextOver,
    predictionsOpen: nextOver !== null,
    lastSeq: m.lastSeq || 0,
    target: m.target ?? null,
    result: m.result ?? null,
    series: m.series || 'Krikbuzz Live Series',
    striker: m.striker || null,
    nonStriker: m.nonStriker || null,
    bowler: m.bowler || null,
    cycle: m.cycle || 0,
    lastResetAt: m.lastResetAt || null,
  };
}

export function ballPublic(b) {
  return { ...b, type: 'ball' };
}
