import mongoose from 'mongoose';

const chatSchema = new mongoose.Schema({
  matchId: { type: String, required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userName: String,
  avatar: { type: String, default: null },
  text: { type: String, required: true },
}, { timestamps: true });

chatSchema.index({ matchId: 1, createdAt: 1 });

export const ChatMessage = mongoose.model('ChatMessage', chatSchema);
