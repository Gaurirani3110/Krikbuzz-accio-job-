import dotenv from 'dotenv';
dotenv.config();

const bool = (v, fallback = false) => (v === undefined ? fallback : String(v).toLowerCase() === 'true');

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 8000),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/krikbuzz_live',
  jwtSecret: process.env.JWT_SECRET || 'change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  geminiTimeoutMs: Number(process.env.GEMINI_TIMEOUT_MS || 5000),
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173')
    .split(',').map(s => s.trim()).filter(Boolean),
  demoMatchId: process.env.DEMO_MATCH_ID || 'demo',
  demoIntervalMs: Number(process.env.DEMO_INTERVAL_MS || 3000),
  adminEmail: (process.env.ADMIN_EMAIL || '').toLowerCase().trim(),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  redisUrl: process.env.REDIS_URL || '',
  redisPrefix: process.env.REDIS_PREFIX || 'krikbuzz',
  vapidPublicKey: process.env.VAPID_PUBLIC_KEY || '',
  vapidPrivateKey: process.env.VAPID_PRIVATE_KEY || '',
  vapidSubject: process.env.VAPID_SUBJECT || 'mailto:admin@example.com',
  trustProxy: bool(process.env.TRUST_PROXY, true),
  simulateOnStart: bool(process.env.SIMULATE_ON_START, true),
  aiEnabled: bool(process.env.AI_ENABLED, true),
};

export function assertProductionConfig() {
  if (config.nodeEnv !== 'production') return;
  const weak = !config.jwtSecret || config.jwtSecret === 'change-me' || config.jwtSecret.length < 16;
  if (weak) {
    throw new Error('JWT_SECRET must be set to a long random value in production.');
  }
}
