import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema({
  name: String,
  shortName: String,
  color: String,
  logo: String,
}, { _id: false });

const matchSchema = new mongoose.Schema({
  matchId: { type: String, required: true, unique: true },
  format: { type: String, default: 'T20' },
  status: { type: String, enum: ['live', 'upcoming', 'completed'], default: 'live' },
  isDemo: { type: Boolean, default: false },
  venue: { type: String, default: '' },
  startTime: { type: Date, default: Date.now },
  teamA: teamSchema,
  teamB: teamSchema,
  innings: { type: Number, default: 1 },
  battingTeam: String,
  bowlingTeam: String,
  score: { type: Object, default: {} },
  oversLimit: { type: Number, default: 20 },
  currentOver: { type: Number, default: 0 },
  currentBallInOver: { type: Number, default: 0 },
  target: { type: Number, default: null },
  result: { type: String, default: null },
  series: { type: String, default: 'Krikbuzz Live Series' },
  striker: String,
  nonStriker: String,
  bowler: String,
  nextBatterIndex: { type: Number, default: 2 },
  bowlerIndex: { type: Number, default: 0 },
  lastSeq: { type: Number, default: 0 },
  cycle: { type: Number, default: 0 },
  lastResetAt: { type: Date, default: null },
}, { timestamps: true });

export const Match = mongoose.model('Match', matchSchema);
