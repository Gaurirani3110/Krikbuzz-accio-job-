function oversText(legalBalls) {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

export function buildInnings(innBalls, match = null) {
  if (!innBalls.length) return null;
  const inningsNum = innBalls[0].innings;
  const battingTeam = innBalls[0].battingTeam;
  const bowlingTeam = innBalls[0].bowlingTeam;
  const batters = {};
  const bowlers = {};
  const extras = { wides: 0, noballs: 0, byes: 0, legbyes: 0, total: 0 };
  const fallOfWickets = [];
  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;

  const ensureBatter = (name) => {
    if (!name) return null;
    if (!batters[name]) {
      batters[name] = {
        name, runs: 0, balls: 0, fours: 0, sixes: 0, out: false, dismissal: 'not out',
      };
    }
    return batters[name];
  };
  const ensureBowler = (name) => {
    if (!name) return null;
    if (!bowlers[name]) bowlers[name] = { name, balls: 0, runs: 0, wickets: 0 };
    return bowlers[name];
  };

  for (const b of innBalls) {
    const bat = ensureBatter(b.striker);
    if (bat) {
      bat.runs += b.runsOffBat || 0;
      if (b.extraType !== 'wide') bat.balls += 1;
      if (b.runsOffBat === 4) bat.fours += 1;
      if (b.runsOffBat === 6) bat.sixes += 1;
    }

    const bw = ensureBowler(b.bowler);
    if (bw) {
      if (b.extraType !== 'wide' && b.extraType !== 'noball') {
        bw.balls += 1;
        legalBalls += 1;
      }
      bw.runs += b.totalRuns || 0;
    } else if (b.extraType !== 'wide' && b.extraType !== 'noball') {
      legalBalls += 1;
    }

    if (b.extraType === 'wide') { extras.wides += b.extras || 0; extras.total += b.extras || 0; }
    if (b.extraType === 'noball') { extras.noballs += b.extras || 0; extras.total += b.extras || 0; }
    if (b.extraType === 'bye') { extras.byes += b.extras || 0; extras.total += b.extras || 0; }
    if (b.extraType === 'legbye') { extras.legbyes += b.extras || 0; extras.total += b.extras || 0; }

    runs += b.totalRuns || 0;
    if (b.isWicket) {
      wickets += 1;
      if (bat) {
        bat.out = true;
        bat.dismissal = b.wicketType || 'out';
      }
      if (bw) bw.wickets += 1;
      fallOfWickets.push({
        score: runs, wickets, batter: b.striker,
        over: `${Number(b.over || 0) + 1}.${b.ball || 0}`,
        wicketType: b.wicketType || 'out',
      });
    }
  }

  // Include current batters even if they have not faced a ball yet.
  if (match && match.innings === inningsNum && match.status === 'live') {
    ensureBatter(match.striker);
    ensureBatter(match.nonStriker);
  }

  return {
    innings: inningsNum,
    battingTeam,
    bowlingTeam,
    runs,
    wickets,
    overs: oversText(legalBalls),
    legalBalls,
    runRate: legalBalls ? Number(((runs / legalBalls) * 6).toFixed(2)) : 0,
    batters: Object.values(batters).map(b => ({
      ...b,
      strikeRate: b.balls ? Number(((b.runs / b.balls) * 100).toFixed(2)) : 0,
    })),
    bowlers: Object.values(bowlers).map(bw => ({
      ...bw,
      overs: oversText(bw.balls),
      economy: bw.balls ? Number((bw.runs / (bw.balls / 6)).toFixed(2)) : 0,
    })),
    extras,
    fallOfWickets,
  };
}

export function buildScorecard(balls, match = null) {
  const sorted = [...balls].sort((a, b) => a.seq - b.seq);
  const innings = [1, 2]
    .map(n => buildInnings(sorted.filter(b => b.innings === n), match))
    .filter(Boolean);
  // An innings can be complete with zero balls only if a team was all out without scoring,
  // which the simulator does not create. Keep this simple and data-driven.
  return innings;
}
