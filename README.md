# Krikbuzz Live

A small live cricket app built for one always-on demo match. A ball drops every three seconds, everyone watching sees it at the same time, and you can predict the next over, chat, check the scorecard, or ask a question about the match.

It's a demo, not a real scoring feed. Scores and players are simulated.

## What you can do
- Follow the live score, current ball, this over, commentary, scorecard, and squads from a phone-friendly layout.
- Pick the next over's run bucket (`0-5`, `6-10`, `11+`). Exact pick gets 10 points, neighbouring bucket gets 3. One pick per over, locked once the over begins.
- Climb the leaderboard as your picks score.
- Chat in Fan Zone with emoji cheers, a rate limit, and basic moderation.
- Tap the floating bubble to ask about the match — answers come from stored match data, with an optional Gemini key on the server for richer replies.
- Join as a guest, sign up, or use the admin demo controls to advance a ball or reset the match.
- Get wicket alerts via Web Push and keep a cached scorecard when offline.

## Layout
- `web/` — Next.js frontend (App Router, TypeScript, Tailwind)
- `backend/` — Express API, MongoDB, WebSocket server, simulator
- `ARCHITECTURE.md` — diagrams, data models, and trade-offs

## Run it locally

You'll need Node 20+, MongoDB on port `27017`, and npm. Redis is optional for a single backend instance.

**Backend** (`http://localhost:8000`):
```bash
cd backend
copy .env.example .env
npm install
npm run dev
```

**Frontend** (`http://localhost:3000`), in a second terminal:
```bash
cd web
copy .env.example .env.local
npm install
npm run dev
```

The defaults in `.env.example` and `.env.local.example` already point at localhost, so it should work out of the box once Mongo is up. Set `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGINS`, and `ADMIN_PASSWORD` properly before putting it online.

## Checks
```bash
cd backend && npm test && npm run test:contract
cd web && npm run typecheck && npm run build
```

## A few things worth knowing
- The demo match id is always `demo`; the simulator loops innings automatically.
- Resetting the demo clears scores, chat, predictions, and summaries, but the delivery `seq` keeps increasing so reconnecting clients don't replay old balls.
- Push works locally with auto-generated VAPID keys. In production, set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` so subscriptions survive restarts.
- Player photos are correctly mapped Wikimedia Commons images; other imagery is generic demo art. Credits are on `/about`.

## Deploying
Frontend goes on Vercel (root directory `web`), backend on Render (root directory `backend`). Point `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_WS_URL` at the Render service, and add the Vercel URL to `CORS_ORIGINS` on Render. A full walkthrough — env vars, Mongo/Redis connections, VAPID keys, and common connection issues — is in `HOW_IT_WORKS_AND_DEPLOY.md` (a local-only note, not committed). `ARCHITECTURE_DIAGRAM.md` in the root has the visual overview.
