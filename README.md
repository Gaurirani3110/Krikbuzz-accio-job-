# Krikbuzz Live

**Tagline:** Every Ball. Every Fan. Every Moment.

Full-stack real-time cricket platform (AccioJob AI Open).

## Structure
- `backend/` — Node.js + Express + MongoDB + WebSockets + JWT (+ optional Gemini)
- `frontend/` — React + Vite + Tailwind CSS

## Quick start

### Backend
```bash
cd backend
npm install
cp .env.example .env   # Windows: Copy-Item .env.example .env
npm run dev
```
Runs on `http://localhost:8000` (`/api/health`).

### Frontend
```bash
cd frontend
npm install
cp .env.example .env   # optional
npm run dev
```
Runs on `http://localhost:5173`.

## Key features
- JWT auth (fan/admin), protected routes
- Demo match `demo` simulated every 3 seconds (DEMO DATA labeled)
- Ball-by-ball storage with increasing `seq`, score computed from deliveries
- WebSocket `/ws?matchId=demo&since=<seq>` with reconnect catch-up
- Predictions (lock before over start, 10/3 scoring), leaderboard
- Real-time chat (rate limit 5/10s, moderation blocks with 422)
- Ask Match AI grounded in stored match data (Gemini optional fallback)

## Config
- `backend/.env`: `MONGODB_URI`, `JWT_SECRET`, optional `GEMINI_API_KEY`
- Make a user admin by setting `role: "admin"` in MongoDB `users` collection.
