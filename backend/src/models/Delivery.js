import mongoose from 'mongoose';

const deliverySchema = new mongoose.Schema({
  type: { type: String, default: 'ball' },
  matchId: { type: String, required: true, index: true },
  seq: { type: Number, required: true },
  innings: { type: Number, required: true },
  over: { type: Number, required: true },
  ball: { type: Number, required: true },
  battingTeam: String,
  bowlingTeam: String,
  striker: String,
  nonStriker: String,
  bowler: String,
  runsOffBat: { type: Number, default: 0 },
  extras: { type: Number, default: 0 },
  extraType: { type: String, default: null },
  totalRuns: { type: Number, default: 0 },
  isWicket: { type: Boolean, default: false },
  wicketType: { type: String, default: null },
  dismissal: { type: String, default: null },
  commentary: { type: String, default: '' },
  aiCommentary: { type: String, default: null },
  timestamp: { type: Date, default: Date.now },
  scoreAfter: { type: Object, default: {} },
  milestone: { type: Object, default: null },
}, { timestamps: true });

deliverySchema.index({ matchId: 1, seq: 1 }, { unique: true });
deliverySchema.index({ matchId: 1, innings: 1, over: 1 });

export const Delivery = mongoose.model('Delivery', deliverySchema);
