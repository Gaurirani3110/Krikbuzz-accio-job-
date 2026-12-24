export type Role = 'fan' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  points: number;
  avatar?: string | null;
}

export interface Team {
  name: string;
  shortName: string;
  color: string;
  logo?: string;
}

export interface TeamScore {
  runs: number;
  wickets: number;
  overs: string;
  runRate: number;
}

export interface ScoreAfter extends TeamScore {
  battingTeam: string;
  innings: number;
}

export interface Match {
  matchId: string;
  format: string;
  status: 'live' | 'upcoming' | 'completed';
  isDemo: boolean;
  venue: string;
  startTime: string;
  teamA: Team;
  teamB: Team;
  innings: number;
  battingTeam: string;
  bowlingTeam: string;
  score: Record<string, TeamScore>;
  oversLimit: number;
  currentOver: number;
  currentBallInOver: number;
  nextOver: number | null;
  predictionsOpen: boolean;
  lastSeq: number;
  target: number | null;
  result: string | null;
  series: string;
  striker?: string | null;
  nonStriker?: string | null;
  bowler?: string | null;
  cycle?: number;
  lastResetAt?: string | null;
}

export interface Milestone {
  type: 'wicket' | 'fifty' | 'hundred' | string;
  title: string;
  message: string;
  player?: string;
}

export interface Ball {
  _id?: string;
  type: 'ball';
  matchId: string;
  seq: number;
  innings: number;
  over: number;
  ball: number;
  battingTeam: string;
  bowlingTeam: string;
  striker: string;
  nonStriker: string;
  bowler: string;
  runsOffBat: number;
  extras: number;
  extraType: 'wide' | 'noball' | 'bye' | 'legbye' | null;
  totalRuns: number;
  isWicket: boolean;
  wicketType: string | null;
  dismissal: string | null;
  commentary: string;
  aiCommentary?: string | null;
  timestamp: string;
  scoreAfter: ScoreAfter;
  milestone?: Milestone | null;
}

export interface Prediction {
  id: string;
  matchId: string;
  userId: string;
  innings: number;
  over: number;
  bucket: '0-5' | '6-10' | '11+';
  status: 'locked' | 'scored';
  pointsAwarded: number;
  actualRuns: number | null;
  actualBucket: string | null;
}

export interface LeaderboardRow {
  rank: number;
  userId: string;
  name: string;
  avatar?: string | null;
  points: number;
  predictions: number;
  exact: number;
  adjacent: number;
  accuracy: number;
}

export interface ChatMessage {
  id: string;
  matchId: string;
  userId: string;
  userName: string;
  avatar?: string | null;
  text: string;
  createdAt: string;
}

export interface ScorecardBatter {
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  out: boolean;
  dismissal: string;
  strikeRate: number;
}

export interface ScorecardBowler {
  name: string;
  balls: number;
  runs: number;
  wickets: number;
  overs: string;
  economy: number;
}

export interface ScorecardInnings {
  innings: number;
  battingTeam: string;
  bowlingTeam: string;
  runs: number;
  wickets: number;
  overs: string;
  legalBalls: number;
  runRate: number;
  batters: ScorecardBatter[];
  bowlers: ScorecardBowler[];
  extras: { wides: number; noballs: number; byes: number; legbyes: number; total: number };
  fallOfWickets: { score: number; wickets: number; batter: string; over: string; wicketType?: string }[];
}

export interface InningsSummary {
  id?: string;
  matchId: string;
  innings: number;
  cycle?: number;
  battingTeam?: string;
  bowlingTeam?: string;
  summary: string;
  highlights: string[];
  source?: 'rules' | 'gemini';
}

export interface AskEntry {
  id: string;
  question: string;
  answer?: string;
  pending: boolean;
  error?: string;
}

