# Krikbuzz Live

A live cricket match-centre demo: one always-live match, one ball every 3 seconds, real-time sync, predictions, chat, and a match Q&A grounded in stored match data.

## What it includes
- **Live match hub (mobile-first):** score, current ball, this over, on-field players, commentary feed, scorecard, squads.
- **Predictions:** predict next-over run bucket (0-5 / 6-10 / 11+). Exact = 10 pts, adjacent = 3, one pick per fan per over, locks on over start.
- **Leaderboard:** points/rank updated from scored predictions.
- **Fan chat:** realtime room chat with moderation + rate limit (5 msgs / 10s).
- **Match Q&A:** asks questions answered from stored match/ball/scorecard data only (rules engine; optional Gemini on server when configured).
- **Auth:** demo fan (fresh guest), signup/login, admin demo.
- **Admin demo controls:** simulate next ball, reset demo (keeps sequence increasing).
- **PWA/offline:** service worker caches app shell + last scorecard; offline scorecard page.
- **Push (optional):** wicket alerts via Web Push; VAPID keys are auto-generated locally and configurable via env for production.
- **No commits made by this agent.**

## Repo layout
- `web/` - Next.js frontend (App Router)
- `backend/` - Express + MongoDB + WebSocket backend
- `ARCHITECTURE.md` - detailed frontend/backend implementation notes

## Run locally

### 1) Backend
```bash
cd backend
cp .env.example .env   # Windows: copy .env.example .env
npm install
npm run dev
```
Backend default: `http://localhost:8000`

Required env: `MONGO_URI`, `JWT_SECRET` (see `backend/.env.example`).

### 2) Frontend
```bash
cd web
cp .env.example .env.local
npm install
npm run dev
```
Frontend default: `http://localhost:3000`

Set `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000` and `NEXT_PUBLIC_WS_URL=ws://localhost:8000` (or matching host).

## Tests (backend)
```bash
cd backend
npm test
npm run test:contract
```

## Notes
- Demo match id is always `demo`. Simulator emits 1 ball every ~3s and loops innings in place.
- Reset clears score/chat/predictions/summaries but keeps `lastSeq` increasing (safe reconnect).
- Player photos (where shown) are correctly mapped, licensed Wikimedia Commons images; other artwork is generic demo imagery. See `/about` for credits.
