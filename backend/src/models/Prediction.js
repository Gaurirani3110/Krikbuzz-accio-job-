import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema({
  matchId: { type: String, required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userName: String,
  innings: { type: Number, required: true },
  over: { type: Number, required: true },
  bucket: { type: String, enum: ['0-5', '6-10', '11+'], required: true },
  status: { type: String, enum: ['locked', 'scored'], default: 'locked' },
  pointsAwarded: { type: Number, default: 0 },
  actualRuns: { type: Number, default: null },
  actualBucket: { type: String, default: null },
}, { timestamps: true });

predictionSchema.index({ matchId: 1, userId: 1, innings: 1, over: 1 }, { unique: true });
predictionSchema.index({ matchId: 1, innings: 1, over: 1 });

export const Prediction = mongoose.model('Prediction', predictionSchema);
