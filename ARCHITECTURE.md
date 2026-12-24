# Krikbuzz Live — Architecture

How the app is put together, with diagrams, the MongoDB data model, and the trade-offs behind the main decisions. For deploy steps and the full env list, see `HOW_IT_WORKS_AND_DEPLOY.md`.

## 1. System overview

```mermaid
flowchart TB
  B["Phone / browser<br/>PWA"]

  subgraph V["Vercel"]
    W["Next.js 15 app<br/>UI + Zustand live store"]
  end

  subgraph R["Render"]
    A["Express API + WebSocket /ws<br/>simulator · scoring · chat · push"]
  end

  M[("MongoDB<br/>7 collections")]
  RD[("Upstash Redis<br/>pub/sub · locks · rate limits")]
  G["Gemini API<br/>optional"]
  P["Web Push"]

  W -->|"pages + client JS"| B
  B -->|"HTTPS /api/*"| A
  B <-->|"WSS /ws?matchId=demo&since=N"| A
  A <--> M
  A <--> RD
  A -.->|"optional"| G
  A -->|"wicket alerts"| P
  P --> B
```

Vercel cannot host a long-lived WebSocket on `/ws`, so the UI lives on Vercel and the Express + `ws` process lives on Render. The browser connects to Render directly using `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_WS_URL`.

## 2. Data flow

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Render API
  participant M as MongoDB

  B->>A: GET /api/matches/demo, /balls, /scorecard, /chat, /leaderboard
  A->>M: read state
  M-->>A: snapshot
  A-->>B: initial data

  B->>A: WS /ws?matchId=demo&since=<last seq>
  A->>M: deliveries with seq > since
  M-->>A: missed balls in order
  A-->>B: catch-up balls, then live events
```

`seq` is a monotonically increasing ball number that never resets, even after a demo reset. That single rule makes reconnect replay and de-duplication straightforward.

## 3. One ball every 3 seconds

```mermaid
flowchart LR
  T["3s timer"] --> L["Per-match lock<br/>in-process + Redis"]
  L --> G["Generate delivery<br/>runs, extras, wicket"]
  G --> S["Save Delivery<br/>+ update Match snapshot"]
  S --> P["Score predictions<br/>when over completes"]
  P --> W["Broadcast ball + match_update"]
  W --> X["Async side effects:<br/>match note · wicket push · innings summary"]
```

The lock stops the simulator tick and an admin's manual "next ball" from producing the same ball. Side effects never block the ball broadcast.

## 4. Multi-instance fan-out (optional Redis)

```mermaid
flowchart LR
  F1["Fans on<br/>Render 1"] <--> I1["Instance 1"]
  F2["Fans on<br/>Render 2"] <--> I2["Instance 2"]
  I1 <-->|"krikbuzz:match:demo"| RD[("Redis pub/sub + leader lock")]
  I2 <--> RD
  I1 <--> M[("MongoDB")]
  I2 <--> M
```

With `REDIS_URL` set, one instance is elected to run the simulator and each instance relays the event to its own connected sockets. Without Redis, run a single backend instance.

## 5. Data model

```mermaid
erDiagram
  USERS ||--o{ PREDICTIONS : makes
  USERS ||--o{ CHATMESSAGES : writes
  USERS ||--o{ PUSHSUBSCRIPTIONS : registers
  MATCHES ||--o{ DELIVERIES : emits
  MATCHES ||--o{ PREDICTIONS : has
  MATCHES ||--o{ CHATMESSAGES : has
  MATCHES ||--o{ INNINGSSUMMARIES : produces

  USERS {
    ObjectId _id PK
    string email UK
    string name
    string passwordHash
    string role "fan | admin"
    number points
  }
  MATCHES {
    string matchId UK
    string status "live | upcoming | completed"
    boolean isDemo
    object teams
    object score
    number innings
    number currentOver
    number currentBallInOver
    number lastSeq "monotonic"
    number cycle "increments on reset"
  }
  DELIVERIES {
    ObjectId _id PK
    string matchId
    number seq
    number innings
    number over
    number ball
    number totalRuns
    boolean isWicket
    string commentary
    string aiCommentary
    object scoreAfter
  }
  PREDICTIONS {
    ObjectId _id PK
    string matchId
    ObjectId userId FK
    number innings
    number over
    string bucket "0-5 | 6-10 | 11+"
    string status "locked | scored"
    number pointsAwarded
  }
  CHATMESSAGES {
    ObjectId _id PK
    string matchId
    ObjectId userId FK
    string text
  }
  INNINGSSUMMARIES {
    ObjectId _id PK
    string matchId
    number innings
    number cycle
    string summary
    array highlights
  }
  PUSHSUBSCRIPTIONS {
    ObjectId _id PK
    ObjectId userId FK
    string endpoint UK
    object keys
  }
```

| Collection | Role | Key indexes / rules |
| --- | --- | --- |
| `users` | Fan and admin accounts, points | unique lowercase `email`; role is never accepted from signup |
| `matches` | Fast scoreboard snapshot | unique `matchId`; `lastSeq` monotonic across resets; `cycle` bumps on reset |
| `deliveries` | Append-only ball log; source of truth for scorecards and replay | unique `(matchId, seq)`; `(matchId, innings, over)` |
| `predictions` | One pick per fan per over | unique `(matchId, userId, innings, over)`; scored at over end |
| `chatmessages` | Fan Zone messages | `(matchId, createdAt)`; blocked messages are not saved |
| `inningssummaries` | Generated at innings end | unique `(matchId, innings, cycle)`; stale-cycle updates discarded |
| `pushsubscriptions` | Web Push endpoints | unique `endpoint`; 404/410 endpoints removed |

`matches` is a read model for fast scoreboard loads; `deliveries` is the event log used to rebuild scorecards and catch up reconnecting clients.

## 6. Reconnect replay

```mermaid
flowchart LR
  C["Connect with since=N"] --> J["Join room<br/>buffer live events"]
  J --> Q["Query deliveries seq > N<br/>send in order"]
  Q --> F["Flush buffered events<br/>drop seq <= lastSentSeq"]
```

The socket joins the room before the database query and buffers live events until replay finishes, so there is no gap and no duplicate ball.

## 7. Frontend structure

```mermaid
flowchart TB
  PR["Providers<br/>API/WS sync · auth · PWA"] --> N["BottomNav / tablet top bar / desktop rail"]
  PR --> GS["GlobalScoreStrip<br/>on non-home pages"]
  PR --> Q["AskChatBubble<br/>Match Q&A"]
  PR --> P["Pages"]
  P --> H["/ Match hub: score, ball, players, predictions, scorecard"]
  P --> O["/matches · /leaderboard · /fan-zone · /profile · /about · /offline"]
```

Every page reads from one Zustand store (`web/src/store/useKrikStore.ts`), which merges the REST snapshot with WebSocket events. There is one socket at the provider level.

## 8. API and WebSocket contract

- REST: `/api/auth/*`, `/api/matches/:id`, `/balls?since=`, `/scorecard`, `/summary`, `/predictions`, `/leaderboard`, `/chat`, `/ask`, `/api/push/*`, `/api/health`.
- WebSocket: `/ws?matchId=demo&since=0` sends `ball`, `match_update`, `ai_commentary`, `chat`, `match_reset`, `innings_summary`.
- Auth: JWT bearer in `localStorage` (`kb_token`); roles enforced server-side (`fan`, `admin`). Admin-only: simulate, reset, push test.
- Chat: 5 messages / 10 s (Redis Lua sliding window when configured), local blocklist then optional Gemini moderation.
- Match Q&A: deterministic rules over stored match facts first, optional Gemini with a numbers-grounding guard; refuses when it cannot answer from data.

## 9. Trade-offs

| Decision | Why | Cost / trade-off |
| --- | --- | --- |
| Next.js on Vercel + Express `ws` on Render | Vercel can't host the long-lived `/ws` endpoint; each platform does what it's good at | Two deployments, CORS config, Render cold starts on free tier |
| Match snapshot + delivery log | Fast scoreboard reads and reliable replay from one append-only log | Snapshot must be kept in sync inside the per-match lock |
| `seq` never resets; reset deletes old data | Simple, safe reconnect replay for a looping demo | Old chat, predictions and summaries disappear on reset |
| Redis optional locally | Dev and tests run with just MongoDB | In-memory rooms and rate limits aren't shared; production needs `REDIS_URL` for multiple instances |
| Rules first, Gemini optional for Q&A | Works with no API key, fast, and cannot invent stats | Less fluent on unusual questions; unknown ones get a fixed refusal |
| Side effects after broadcast | Ball feed stays responsive even if Gemini or push is slow | Match note arrives a moment after the ball |
| Ephemeral VAPID keys locally | Push works out of the box without key setup | Subscriptions break on backend restart; production needs persistent `VAPID_*` env vars |
| One Zustand store + one WebSocket | No duplicate feeds or competing sockets across pages | All live state is client-side; relies on REST snapshot plus replay on load |
| PWA cache + `localStorage` snapshot | Offline scorecard with no extra storage layer | Offline data is only as fresh as the last visit; no offline writes |

## 10. Where this could break at scale

1. **Socket count on one Render instance** — need multiple WS nodes behind a load balancer with Redis pub/sub (already wired).
2. **Reconnect replay storms** — cap replay pages, add jittered backoff, cache snapshots.
3. **Chat volume** — throttle/batch chat broadcasts; Redis sliding window protects writes.
4. **AI latency/cost** — keep it off the hot path, queue with strict timeouts, drop calls under load.
5. **Free-tier limits** — Render sleeps, Atlas/Upstash/Vercel have quotas; fine for evaluation, not 100k fans.
