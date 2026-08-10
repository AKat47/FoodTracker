# Family Food Tracker

A mobile-first React app that tracks food your family eats outside, buys outside, or orders in — backed by **MongoDB** with a full Express REST API.

## Architecture

```
family-food-tracker/
├── server/                     ← Express + MongoDB backend (local dev)
│   ├── index.js                  Entry point — boot Express, connect DB
│   ├── db.js                     Mongoose connection (boot retry + serverless-cached)
│   ├── models/
│   │   └── Entry.js              Mongoose schema & model
│   ├── routes/
│   │   └── entries.js            CRUD + aggregation routes
│   └── middleware/
│       └── errorHandler.js       Central error handler
│
├── api/
│   └── index.js                 ← Vercel serverless entry point (wraps the same
│                                    Express app/routes/model as server/, with a
│                                    cached DB connection instead of boot-time retry)
├── vercel.json                  Rewrites /api/* to the serverless function
│
└── src/                        ← React frontend (Vite)
    ├── constants/index.js        Categories, members, colours
    ├── utils/index.js            formatCurrency, formatDate, groupByDate
    ├── api/
    │   └── mongoApi.js           REST client (fetch wrapper for /api/*)
    ├── hooks/
    │   ├── useEntries.js         All CRUD state + async ops (MongoDB)
    │   ├── useEntryForm.js       Form state, startEdit, reset
    │   └── useToast.js           Self-clearing toast
    ├── styles/global.css
    ├── components/
    │   ├── primitives/           Spinner, Toast, EmptyState
    │   ├── layout/               AppHeader, SyncBadge, TabBar, FAB
    │   ├── filters/              CategoryFilter, MemberFilter, FilterBar, SummaryStrip
    │   ├── entries/              EntryBadges, EntryActions, EntryCard, DateGroup, EntryList
    │   ├── form/                 SegmentedControl, FormField, AddForm
    │   ├── stats/                GrandTotalCard, StatRow, StatSection
    │   └── screens/              HomeView, StatsView, InitScreen, ConnectedShell
    ├── App.jsx
    └── main.jsx
```

## REST API

| Method | Endpoint                    | Description                    |
|--------|-----------------------------|--------------------------------|
| GET    | /api/entries                | Get all entries (filterable)   |
| GET    | /api/entries/:id            | Get one entry                  |
| POST   | /api/entries                | Create new entry               |
| PUT    | /api/entries/:id            | Update entry                   |
| DELETE | /api/entries/:id            | Delete entry                   |
| GET    | /api/entries/stats/summary  | Aggregated totals              |

**Query params for GET /api/entries:** `?category=Eat+Outside&member=Dad`

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env — set MONGODB_URI and PORT
```

### 3. Start MongoDB
```bash
# Local (Homebrew):
brew services start mongodb-community

# Or with Docker:
docker run -d -p 27017:27017 --name mongo mongo:7
```

### 4. Run (frontend + backend together)
```bash
npm run dev
```

This starts:
- **Express** on `http://localhost:5000`
- **Vite** on `http://localhost:5173` (proxies `/api/*` to Express)

### Separate terminals
```bash
npm run server        # Express only
npm run dev:client    # Vite only
```

## Production

```bash
npm run build
# Serve dist/ with any static host
# Point VITE_API_URL in .env to your deployed API
```

## MongoDB Atlas (cloud)

Replace `MONGODB_URI` in `.env` with your Atlas connection string:
```
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/family-food-tracker
```

## Deploying to Vercel

Vercel runs the frontend as a static build and `api/index.js` as a serverless
function (rewritten from `/api/*` via `vercel.json`) — there's no long-lived
Express process, so this needs a **hosted** MongoDB (Atlas), not `localhost`.

1. Create a free [MongoDB Atlas](https://cloud.mongodb.com) cluster and grab
   its connection string.
2. In the Vercel project settings, add an environment variable:
   ```
   MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/family-food-tracker
   ```
3. Push to the connected Git branch (or run `vercel deploy`). Vercel
   auto-detects the Vite framework (`npm run build` → `dist/`) and picks up
   `api/index.js` as a Node function automatically — no other config needed.
4. Frontend calls to `/api/*` resolve on the same domain as the deployed app
   (see `src/api/mongoApi.js`), so `VITE_API_URL` doesn't need to be set.
