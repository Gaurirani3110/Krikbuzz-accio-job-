# Krikbuzz Live Backend (Node.js + Express)

## Setup
```bash
cd backend
npm install
cp .env.example .env   # Windows: Copy-Item .env.example .env
npm run dev
```

Server: `http://localhost:8000`
Health: `GET /api/health` -> `{"status":"ok"}`

## Notes
- MongoDB required (`MONGODB_URI` in `.env`)
- Demo match (`demo`) is auto-created and simulated every 3 seconds
- Set a user's `role` to `admin` in MongoDB to use `POST /api/matches/:id/simulate`
