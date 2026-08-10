import "dotenv/config";
import express  from "express";
import cors     from "cors";
import { connectServerless } from "../server/db.js";
import entriesRouter         from "../server/routes/entries.js";
import { errorHandler }      from "../server/middleware/errorHandler.js";

const app = express();

app.use(cors());
app.use(express.json());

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
