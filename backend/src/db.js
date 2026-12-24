import mongoose from 'mongoose';
import { config } from './config.js';

export async function connectDb(uri = config.mongodbUri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('[db] connected');
}

export async function disconnectDb() {
  await mongoose.disconnect();
}

export async function ensureIndexes(models) {
  for (const model of models) {
    try {
      await model.createIndexes();
    } catch (e) {
      console.error(`[db] index warning for ${model.modelName}:`, e.message);
    }
  }
}
