# Krikbuzz Live – Real-Time Cricket Match Centre

A responsive, multi-page cricket match centre with an always-running demo innings, ball-by-ball WebSocket updates, predictions, leaderboard, authenticated fan chat, match-data Q&A, and an admin console.

## Features

- Auto-starting `demo` simulator: one delivery every 2.5 seconds, persistent ball history, legal/illegal deliveries, overs, score, wickets, strike changes, and run rate.
- SQLite storage via `better-sqlite3`, with foreign keys, uniqueness constraints, indexes, and persistent-disk support.
- Signup/login with bcrypt password hashes, JWT auth, fan/admin authorization, and optional environment-seeded admin account.
- Live WebSocket ball feed with short-lived scoped read tokens, monotonically increasing sequence IDs, replay from `since`, and client reconnect recovery.
- Per-over prediction buckets, lock-on-first-delivery, automatic scoring, and a points leaderboard.
- Persisted real-time fan chat, per-user rate limit, moderation, and safe local fallback when Gemini is unavailable.
- Database-grounded Ask the Match answers; unknown information returns the required unavailable response.
- Optional Gemini commentary and moderation; the simulator and feed do not wait for AI.
- Responsive home, live match, login, signup, predictions, leaderboard, chat, Q&A, profile, and admin pages.

## Technology and architecture

- **Frontend:** React 18, Vite, JavaScript, Tailwind CSS, React Router, Axios, Lucide React.
- **Backend:** Node.js 22+, Express, native `ws`, JWT, bcrypt.
- **Database/AI:** SQLite with `better-sqlite3`; Google Gemini through the server-only `@google/genai` SDK.
- **Tests:** Jest, Supertest, and WebSocket integration tests.
- **Deployment:** Vercel frontend; Render backend with a persistent disk.

The root npm package is a workspace monorepo. The API is layered under `server/src` into routes, controllers, middleware, services, WebSocket, simulator, and configuration. Database initialization and SQL schema are in `server/database`. The React app keeps pages, reusable components, context, hooks, styles, and API/WebSocket clients under `client/src`.

## Local setup

1. Install Node.js 22 LTS (includes npm).
2. From the project root, copy `.env.example` to `.env`.
3. Replace `JWT_SECRET` with a long random secret. Add a Google Gemini API key to `GEMINI_API_KEY` to enable the optional Gemini features. Without a key, commentary and moderation use local fallbacks.
4. Optional admin bootstrap: set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` before starting the server. Admin accounts are never created from public signup.
5. Install dependencies with `npm install`.
6. Start both apps using `npm run dev`.

- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- Health: http://localhost:5000/api/health
- SQLite default: `server/database/krikbuzz.db` (configured by `DATABASE_PATH`; relative paths resolve from the server workspace).

Root scripts: `npm run dev`, `npm run dev:client`, `npm run dev:server`, `npm run build`, `npm test`, `npm start`.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `PORT` | Express/WebSocket server port; default `5000`. |
| `JWT_SECRET` | Signing key for user and scoped WebSocket tokens. Required in production. |
| `GEMINI_API_KEY` | Optional server-only Gemini API key. Never expose it as a `VITE_` variable. |
| `GEMINI_MODEL` | Optional model override; defaults to `gemini-2.5-flash`. |
| `CLIENT_URL` | Allowed CORS origin(s); comma-separated values are supported. |
| `DATABASE_PATH` | SQLite file path; Render uses `/var/data/krikbuzz.db`. |
| `VITE_API_URL` | Client API origin, e.g. `http://localhost:5000`. |
| `VITE_WS_URL` | Client WebSocket origin, e.g. `ws://localhost:5000`. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Optional server bootstrap for the initial admin account. |

Never commit `.env`. `.gitignore` excludes environment files, node modules, build output, and local SQLite files.

## API

All JSON endpoints are prefixed with `/api`.

| Method | Path | Access / purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check: `{ "status": "ok" }`. |
| `POST` | `/api/auth/signup` | `{ name, email, password }`; returns `{ token, user }`; public role is always `fan`. |
| `POST` | `/api/auth/login` | `{ email, password }`; returns `{ token, user }`. |
| `GET` | `/api/auth/me`, `/api/profile` | Bearer token; account and prediction statistics. |
| `GET` | `/api/matches` | Available match list including `demo`. |
| `GET` | `/api/matches/:id/balls?since=<seq>` | Stored balls whose sequence is greater than `since`, ascending. |
| `GET` | `/api/matches/:id/feed` | Most recent 60 balls for page initialization. |
| `POST` | `/api/matches/:id/predictions` | Bearer token; `{ innings, over, bucket }`; bucket is `0-5`, `6-10`, or `11+`. |
| `GET` | `/api/matches/:id/predictions` | Bearer token; current open over and the user’s history. |
| `GET` | `/api/matches/:id/leaderboard` | Prediction rankings and points. |
| `GET`, `POST` | `/api/matches/:id/chat` | Bearer token; history or `{ text }`; blocked text returns HTTP 422. |
| `POST` | `/api/matches/:id/ask` | `{ question }`; response `{ answer }` based on stored match facts. |
| `POST` | `/api/matches/:id/simulate` | Admin Bearer token only; generates and broadcasts one ball. |
| `GET` | `/api/admin/dashboard` | Admin Bearer token only; service and activity metrics. |
| `GET` | `/api/ws-token?matchId=demo` | Short-lived scoped token for a read-only match WebSocket. |

Signup requires a valid email and a password of 8+ characters with uppercase, lowercase, and a digit. Authenticated requests use `Authorization: Bearer <token>`.

## WebSocket

Connect to `/ws?matchId=demo&since=<last-seq>&token=<scoped-or-user-jwt>`. The frontend receives a short-lived match-scoped token from `/api/ws-token`; authenticated chat clients may use their user JWT. Missed balls are replayed in ascending sequence order before subsequent live broadcasts. Messages use JSON `type: "ball"` with an increasing integer `seq`; asynchronous commentary arrives as `type: "commentary"`, and fan messages as `type: "chat"`.

## Database and simulator

The SQLite schema is initialized automatically on server startup and seeds the `demo` match. Foreign keys and WAL mode are enabled. The simulator starts with the backend, persists each delivery before broadcasting, and rotates innings after 10 wickets or 20 overs. Wides and no-balls do not advance legal balls; byes and leg-byes do. Predictions lock when the target over begins and score after six legal deliveries.

## Tests

Run `npm test` from the root. The server integration suite covers health, signup/duplicate prevention, login/JWT, fan/admin roles, match and ball APIs, legal/illegal scoring, predictions/locking/leaderboard, chat moderation/rate limiting, factual Q&A, and WebSocket replay/broadcast. It uses an isolated in-memory SQLite database.

## Deployment

### Vercel (frontend)

Connect the repository to Vercel with the repository root as the project root; `vercel.json` builds the client workspace and serves `client/dist`. Set `VITE_API_URL` to the deployed Render API origin and `VITE_WS_URL` to its `wss://` origin. These are public endpoints only; do not put Gemini or JWT secrets in frontend variables.

### Render (backend)

The included `render.yaml` defines both a free backend web service and a free static frontend. Set `JWT_SECRET`, and add optional Gemini/admin secrets in Render’s environment settings. The frontend build receives the backend API and `wss://` URLs from the Blueprint. Confirm the backend health check at `/api/health`. **Free web instances use an ephemeral filesystem and may spin down after inactivity; the SQLite demo data can reset after restarts/redeploys and the simulator pauses while the service is asleep.** For durable data and an always-running feed, upgrade the backend service and attach a persistent disk, then set `DATABASE_PATH=/var/data/krikbuzz.db`.

## Current limitations

- The simulator uses deterministic rules with randomized ball outcomes; it is a demo match, not a real-world fixture feed.
- Gemini is optional. With no key, AI commentary uses local templates, chat uses a local keyword safety fallback, and Q&A returns verified database answers directly.
- The demo match intentionally continues by starting a new innings after a completed innings so the live feed remains active.
- On the free Render plan the database is intentionally ephemeral; persistent storage requires a paid disk.
-## 🚀 Live Demo

**KrikBuzz Live – Cricket Live Score Website**

🌐 **Live Website:** [Click Here to View KrikBuzz Live](https://krikbuzz-live-site.onrender.com)


