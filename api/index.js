import "dotenv/config";
import express  from "express";
import cors     from "cors";
import { connectServerless } from "../server/db.js";
import entriesRouter         from "../server/routes/entries.js";
import { errorHandler }      from "../server/middleware/errorHandler.js";
import { requireAccessKey }  from "../server/middleware/auth.js";
import { makeScanRouter }    from "../server/routes/scan.js";

const app = express();
app.disable("x-powered-by");

// The frontend is served from the same Vercel domain, so no cross-origin
// access is needed by default. Set ALLOWED_ORIGINS (comma-separated) only if
// the API is called from another domain.
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : false }));

// Bill scanning takes a photo, so it gets a bigger body limit than the rest
// and does not need MongoDB. It still needs the family access key.
app.use("/api/scan", requireAccessKey(), express.json({ limit: "5mb" }), makeScanRouter());

app.use(express.json({ limit: "20kb" }));

// Every data route needs the shared family access key. Checked before the DB
// connection so unauthenticated requests never touch MongoDB. Fails closed
// (503) if APP_ACCESS_KEY is not set in the Vercel project.
app.use("/api/entries", requireAccessKey());

// Ensure a DB connection before any route runs (cached across warm invocations)
app.use(async (_req, res, next) => {
  try {
    await connectServerless(process.env.MONGODB_URI);
    next();
  } catch (err) {
    next(err);
  }
});

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/entries", entriesRouter);

app.use(errorHandler);

export default app;
