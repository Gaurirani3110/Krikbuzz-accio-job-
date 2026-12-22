import http from 'http';
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { connectDb } from './db.js';
import authRoutes from './routes/auth.js';
import matchRoutes from './routes/matches.js';
import predictionRoutes from './routes/predictions.js';
import chatRoutes from './routes/chat.js';
import askRoutes from './routes/ask.js';
import { attachWebSocket, broadcast } from './services/ws.js';
import { ensureDemoMatch, generateNextBall, resetDemoMatch } from './services/simulator.js';
import { generateAiCommentary } from './services/ai.js';
import { Match } from './models/Match.js';
import { Delivery } from './models/Delivery.js';

const app = express();
app.use(cors({ origin: config.corsOrigins, credentials: true }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/matches', predictionRoutes);
app.use('/api/matches', chatRoutes);
app.use('/api/matches', askRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ detail: 'Internal server error' });
});

const server = http.createServer(app);
attachWebSocket(server);

async function tickDemo() {
  try {
    let match = await ensureDemoMatch();
    if (match.status === 'completed' && match.isDemo) {
      // brief pause then reset loop
      match = await resetDemoMatch();
    }
    const ball = await generateNextBall(await Match.findOne({ matchId: config.demoMatchId }));
    if (ball && !ball.reset) {
      broadcast(config.demoMatchId, { ...ball, type: 'ball' });
      // async AI commentary update (non-blocking)
      (async () => {
        try {
          const freshMatch = await Match.findOne({ matchId: config.demoMatchId }).lean();
          const ai = await generateAiCommentary(ball, freshMatch || match);
          await Delivery.updateOne({ matchId: config.demoMatchId, seq: ball.seq }, { $set: { aiCommentary: ai } });
          broadcast(config.demoMatchId, { type: 'ai_commentary', matchId: config.demoMatchId, seq: ball.seq, aiCommentary: ai });
        } catch (e) {
          console.error('[ai]', e.message);
        }
      })();
    } else if (ball && ball.reset) {
      await resetDemoMatch();
    }
  } catch (e) {
    console.error('[simulator tick]', e.message);
  }
}

async function start() {
  await connectDb();
  await ensureDemoMatch();
  server.listen(config.port, () => {
    console.log(`[server] listening on http://localhost:${config.port}`);
  });
  // 1 ball every 3 seconds
  setInterval(tickDemo, 3000);
}

start().catch((e) => {
  console.error('Failed to start server', e);
  process.exit(1);
});
