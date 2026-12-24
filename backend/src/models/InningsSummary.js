import mongoose from 'mongoose';

const inningsSummarySchema = new mongoose.Schema({
  matchId: { type: String, required: true, index: true },
  innings: { type: Number, required: true },
  cycle: { type: Number, default: 0 },
  battingTeam: String,
  bowlingTeam: String,
  summary: { type: String, required: true },
  highlights: { type: [String], default: [] },
  source: { type: String, enum: ['rules', 'gemini'], default: 'rules' },
  facts: { type: Object, default: {} },
}, { timestamps: true });

inningsSummarySchema.index({ matchId: 1, innings: 1, cycle: 1 }, { unique: true });

export const InningsSummary = mongoose.model('InningsSummary', inningsSummarySchema);
