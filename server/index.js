import "dotenv/config";
import express   from "express";
import cors      from "cors";
import { connectDB }     from "./db.js";
import entriesRouter     from "./routes/entries.js";
import { errorHandler }  from "./middleware/errorHandler.js";
import { requireAccessKey } from "./middleware/auth.js";
import { makeScanRouter }   from "./routes/scan.js";

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ────────────────────────────────────────────────────────────────
app.disable("x-powered-by");
app.use(cors({ origin: "http://localhost:5173" }));  // Vite dev server

// Bill scanning: bigger body limit for the photo; no database needed.
app.use("/api/scan", requireAccessKey({ allowWhenUnset: true }), express.json({ limit: "5mb" }), makeScanRouter());

app.use(express.json({ limit: "20kb" }));

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => res.json({ status: "ok" }));

// ── Routes ────────────────────────────────────────────────────────────────────
// Locally the access key is optional (open if APP_ACCESS_KEY is unset) so
// `npm run dev` keeps working out of the box; set it to test the key flow.
if (!process.env.APP_ACCESS_KEY) {
  console.warn("[Server] APP_ACCESS_KEY is not set: /api/entries is open to anyone who can reach this port");
}
app.use("/api/entries", requireAccessKey({ allowWhenUnset: true }), entriesRouter);

// ── Central error handler (must be last) ─────────────────────────────────────
app.use(errorHandler);

// ── Boot ──────────────────────────────────────────────────────────────────────
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/family-food-tracker";

connectDB(MONGODB_URI)
  .then(() => {
    app.listen(PORT, () =>
      console.log(`[Server] Running on http://localhost:${PORT}`)
    );
  })
  .catch((err) => {
    console.error("[Server] Failed to start:", err.message);
    process.exit(1);
  });
