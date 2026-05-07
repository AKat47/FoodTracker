import "dotenv/config";
import express   from "express";
import cors      from "cors";
import { connectDB }     from "./db.js";
import entriesRouter     from "./routes/entries.js";
import { errorHandler }  from "./middleware/errorHandler.js";

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: "http://localhost:5173" }));  // Vite dev server
app.use(express.json());

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => res.json({ status: "ok" }));

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/api/entries", entriesRouter);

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
