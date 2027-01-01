# Family Food Tracker

A mobile-first React app for tracking what a family spends on food it eats
out, buys outside, or orders in. Entries are stored in **MongoDB** behind a
small Express REST API that runs either as a local server or as a single
**Vercel** serverless function.

## Features

- **Log** – add, edit and delete entries (item, amount in ₹, category,
  family member, date, note). New entries default to today's local date.
- **Filters** – by category (Eat Outside / Buy Outside / Order In) and by
  member, with a running count and total.
- **Calendar** – month grid showing which days have entries, with "this
  week / this month / this year" day-logging and spend stats, and a day sheet
  listing that day's entries.
- **Stats** – grand total plus breakdowns by category and by member.
- **Scan** – photograph a bill and Claude reads the shop, date, total and
  line items. They fill in the form for you to check and edit, and the bill
  is saved as one entry whose total is what gets counted, with each item
  (name, quantity, price) kept as its own line and listed under the bill in
  the log. If reading fails, the same form is left to fill in by hand.
  Photos are not stored.
- **Family access key** – the API only answers requests that carry the shared
  key (see [Security](#security)).

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser (React 19 + Vite SPA)"]
    UI["Screens: Log · Calendar · Stats · Scan"]
    Hooks["useEntries / useEntryForm / useToast"]
    Client["src/api/mongoApi.js<br/>fetch wrapper + X-Access-Key"]
    Store[("localStorage<br/>family access key")]
    UI --> Hooks --> Client
    Store -.-> Client
  end

  subgraph API["Express 5 API"]
    direction TB
    Auth["requireAccessKey<br/>(APP_ACCESS_KEY)"]
    Routes["server/routes/entries.js<br/>CRUD + stats aggregation"]
    Model["server/models/Entry.js<br/>Mongoose schema"]
    Err["errorHandler"]
    Auth --> Routes --> Model
    Routes --> Err
  end

  Vercel["Vercel: api/index.js<br/>(serverless, cached connection)"]
  Local["Local: server/index.js<br/>(port 5000, Vite proxies /api)"]
  DB[("MongoDB<br/>Atlas or local")]

  Client -- "/api/*" --> Vercel
  Client -- "/api/* (dev proxy)" --> Local
  Vercel --> Auth
  Local --> Auth
  Model --> DB
```

The same router, model and error handler are used in both deployments:

| Entry point       | When                          | DB connection                                  | CORS                                   | Access key when `APP_ACCESS_KEY` is unset |
|-------------------|-------------------------------|------------------------------------------------|----------------------------------------|-------------------------------------------|
| `server/index.js` | `npm run dev` / `npm run server` | `connectDB`: up to 5 attempts at boot        | `http://localhost:5173` only           | Open (warning logged)                     |
| `api/index.js`    | Vercel function               | `connectServerless`: one promise, cached across warm invocations | Same-origin unless `ALLOWED_ORIGINS` is set | **Fails closed (503)**                    |

### Adding an entry

```mermaid
sequenceDiagram
  actor U as Family member
  participant App as React app
  participant API as Express / Vercel function
  participant DB as MongoDB

  U->>App: Enter access key, tap "Connect & Load"
  App->>App: Save key in localStorage
  App->>API: GET /api/entries (X-Access-Key)
  API->>API: requireAccessKey (401 if wrong, 503 if unset on Vercel)
  API->>DB: find().sort({date:-1, createdAt:-1})
  DB-->>API: entries
  API-->>App: JSON (id instead of _id)
  U->>App: Fill the Add form (or Scan → review)
  App->>API: POST /api/entries {category, member, item, amount, date, note}
  API->>API: Pick whitelisted fields, reject non-string values
  API->>DB: Entry.create (schema validation)
  DB-->>API: saved document
  API-->>App: 201 + entry
  App-->>U: Toast "Saved to MongoDB ✓"
```

## Tech stack

| Layer     | Tools |
|-----------|-------|
| Frontend  | React 19, Vite 8 (`@vitejs/plugin-react`), plain CSS |
| API       | Node.js 22, Express 5, `cors`, `dotenv` |
| Data      | MongoDB via Mongoose 9 |
| Bill reading | Claude API (`@anthropic-ai/sdk`, structured output with `zod`), model `claude-opus-5-6` |
| Tests     | Vitest 5, Testing Library (React, user-event, jest-dom), jsdom, supertest |
| Tooling   | ESLint 10 (React Hooks, React Refresh), concurrently |
| Hosting   | Vercel (static build + one Node function), MongoDB Atlas |

## Repository layout

```
├── api/index.js                Vercel serverless entry (wraps server/ routes)
├── vercel.json                 Rewrites /api/* to the function
├── server/
│   ├── index.js                Local Express server (port 5000)
│   ├── db.js                   connectDB (boot retries) + connectServerless (cached)
│   ├── models/Entry.js         Mongoose schema: category, member, item, amount, date, note
│   ├── routes/entries.js       CRUD + /stats/summary, input checks
│   ├── routes/scan.js          POST /api/scan: bill photo → Claude → merchant, date, total, items
│   └── middleware/
│       ├── auth.js             requireAccessKey (X-Access-Key vs APP_ACCESS_KEY)
│       └── errorHandler.js     Validation/Cast errors → 400, hides 5xx details
├── src/
│   ├── main.jsx, App.jsx       Connect screen → ConnectedShell
│   ├── api/
│   │   ├── mongoApi.js         REST client used by the app (entries + scanReceipt)
│   │   └── accessKey.js        Stores the family key in localStorage
│   ├── hooks/                  useEntries, useEntryForm, useToast
│   ├── components/             screens, calendar, entries, filters, form, layout, scan, stats, primitives
│   ├── constants/, utils/      Categories, members, colours; dates and currency helpers
│   └── styles/global.css
├── tests/
│   ├── client/                 Components, hooks, API client, utils, constants
│   └── server/                 Routes, auth + Vercel function, model
├── start.sh                    One-shot local launcher (installs deps, starts MongoDB)
└── .github/workflows/ci.yml    CI: npm ci → npm test → npm run build
```

## REST API

All `/api/entries` and `/api/scan` routes need the header `X-Access-Key: <APP_ACCESS_KEY>`.

| Method | Endpoint                    | Description                          |
|--------|-----------------------------|--------------------------------------|
| GET    | /api/entries                | All entries, newest first            |
| GET    | /api/entries/:id            | One entry                            |
| POST   | /api/entries                | Create an entry                      |
| PUT    | /api/entries/:id            | Replace an entry's editable fields   |
| DELETE | /api/entries/:id            | Delete an entry                      |
| GET    | /api/entries/stats/summary  | Grand total and per-category/member totals |
| POST   | /api/scan                   | Read a bill photo: body `{ image: <base64>, mediaType }`, returns `{ merchant, date, total, category, items }` |
| GET    | /api/health (Vercel), /health (local) | Liveness, no key needed (the Vercel one also connects to MongoDB) |

Optional filters for `GET /api/entries`: `?category=Eat+Outside&member=Dad`
(each must be a single value).

Body fields: `category` (one of the three categories), `member` (≤ 50 chars),
`item` (≤ 200), `amount` (number ≥ 0, the bill total), `date` (`YYYY-MM-DD`), `note`
(≤ 1000), and optional `items`: up to 100 bill lines
`{ name (≤ 200), quantity (number, default 1), amount (number, default 0) }`. Errors come back as `{ "error": "...", "details"?: [...] }` with
400 (validation / bad id), 401 (key), 404, 413 (body over 20 kB) or 503.

## Local setup

Requirements: **Node.js 22** (what CI uses; `concurrently` 10 and Vite 8
need it) and MongoDB (local or Atlas).

```bash
npm install
cp .env.example .env          # set MONGODB_URI; optionally APP_ACCESS_KEY
brew services start mongodb-community   # or: docker run -d -p 27017:27017 mongo:7
npm run dev                   # Express on :5000 + Vite on :5173 (proxies /api)
```

Open http://localhost:5173. If `APP_ACCESS_KEY` is set, type the same value
into "Family access key" on the connect screen; if it is unset the local API
is open and the field can be left blank. `./start.sh` does the install and
MongoDB check for you.

Other scripts: `npm run server` (API only), `npm run dev:client` (Vite only),
`npm run build`, `npm run preview`, `npm run lint`.

## Environment variables

| Name              | Purpose | Used in | Required |
|-------------------|---------|---------|----------|
| `MONGODB_URI`     | MongoDB connection string | `server/index.js`, `api/index.js` | Yes on Vercel; local default `mongodb://localhost:27017/family-food-tracker` |
| `APP_ACCESS_KEY`  | Shared family key every `/api/entries` request must send as `X-Access-Key` | `server/middleware/auth.js` | **Yes on Vercel** (503 without it); optional locally |
| `ANTHROPIC_API_KEY` | Claude API key used by `/api/scan` to read bills | `server/routes/scan.js` | Only for bill scanning (503 from `/api/scan` without it; the rest of the app works) |
| `ALLOWED_ORIGINS` | Comma-separated origins allowed to call the Vercel API cross-site | `api/index.js` | No (leave unset when app and API share a domain) |
| `PORT`            | Local Express port (default 5000) | `server/index.js` | No |
| `VITE_API_URL`    | API base URL baked into the frontend build (default `/api`) | `src/api/mongoApi.js` | No. Public in the bundle, so never put secrets in `VITE_*` |

Generate a key with
`node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"`
and share it with the family out of band. Each device asks for it once.

## Tests

```bash
npm test          # vitest run (jsdom for client, node for server files)
npm run test:watch
```

The suite never touches a real database: the Mongoose model and connection
helper are mocked, and the API is exercised with supertest, including the
Vercel entry point's access-key, CORS and body-size behaviour.

## CI

`.github/workflows/ci.yml` runs on every push and pull request on Node 22:
`npm ci` → `npm test` → `npm run build`.

## Deploying to Vercel

Vercel builds the Vite app (`npm run build` → `dist/`) and runs
`api/index.js` as a Node function (`vercel.json` rewrites `/api/*` to it).
There's no long-lived process, so use a hosted MongoDB such as Atlas.

1. Create a MongoDB Atlas cluster and database user; allow Vercel to reach
   it in Atlas network access.
2. In Vercel project settings → Environment Variables, set `MONGODB_URI`
   and `APP_ACCESS_KEY` (Production and Preview), plus `ANTHROPIC_API_KEY`
   for bill scanning (create one in the Claude Console at
   https://platform.claude.com).
3. Push to the connected branch or run `vercel deploy`.
4. Open the site and enter the access key on the connect screen.

The frontend calls `/api/*` on its own domain, so `VITE_API_URL` and
`ALLOWED_ORIGINS` are not needed.

## Security

- The API is public on the internet, so every `/api/entries` route checks
  the shared access key (constant-time compare). On Vercel a missing
  `APP_ACCESS_KEY` makes the API refuse all data requests rather than run open.
- The key lives in the browser's `localStorage`, not in the build. Anyone
  holding the key can read and change all entries; rotate it by changing
  `APP_ACCESS_KEY` and re-entering it on each device.
- Request bodies and filters must be plain strings/numbers (no Mongo
  operators); Mongoose `sanitizeFilter` is on as a second layer.
- Cross-origin requests are refused unless listed in `ALLOWED_ORIGINS`.
- Server errors return a generic message; details go to the server log.
- Bill photos go from the browser to `/api/scan` and on to the Claude API
  (model `claude-opus-5-6`). They are not saved by the app. The Anthropic
  key stays on the server and is never sent to the browser.

## Known limitations

- One shared key for the whole family: no per-person accounts, no audit of
  who changed what, and no rate limiting on key guesses (use a long random key).
- Bill scanning costs a small amount per photo on the Anthropic account, and
  `/api/scan` has no rate limit beyond the access key.
- Claude Opus 5.6 requires 30-day data retention on the Anthropic account
  (not zero data retention); change `SCAN_MODEL` in `server/routes/scan.js`
  to use another model.
- `/api/health` on Vercel connects to MongoDB, so it reports DB problems as 500.
- The family member list (`Dad`, `Mom`, `Kid 1`, `Kid 2`) is hard-coded in
  `src/constants`.
