import mongoose from "mongoose";

// Defence in depth against query-operator injection: any `$`-prefixed object
// that reaches a query filter is treated as a literal value, not an operator.
mongoose.set("sanitizeFilter", true);

const MAX_RETRIES = 5;
const RETRY_DELAY = 3000; // ms

export async function connectDB(uri) {
  let attempt = 0;
  while (attempt < MAX_RETRIES) {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
      });
      console.log(`[DB] Connected to MongoDB`);
      return;
    } catch (err) {
      attempt++;
      console.error(`[DB] Connection attempt ${attempt}/${MAX_RETRIES} failed: ${err.message}`);
      if (attempt < MAX_RETRIES) {
        console.log(`[DB] Retrying in ${RETRY_DELAY / 1000}s…`);
        await new Promise((r) => setTimeout(r, RETRY_DELAY));
      }
    }
  }
  throw new Error("Could not connect to MongoDB after multiple attempts.");
}

mongoose.connection.on("disconnected", () => console.warn("[DB] Disconnected"));
mongoose.connection.on("error",        (err) => console.error("[DB] Error:", err.message));

/**
 * Connect for serverless environments (e.g. Vercel functions).
 * Caches the connection promise on `global` so warm invocations of the
 * same function instance reuse it instead of reconnecting per-request,
 * and fails fast (no multi-attempt retry loop) to stay under function
 * timeouts on a cold start.
 */
const globalForMongo = globalThis;

export async function connectServerless(uri) {
  if (!globalForMongo._mongooseConn) {
    globalForMongo._mongooseConn = { promise: null };
  }
  const cache = globalForMongo._mongooseConn;

  if (mongoose.connection.readyState === 1) return mongoose.connection;

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 8000 })
      .catch((err) => {
        cache.promise = null; // allow retry on next invocation
        throw err;
      });
  }

  await cache.promise;
  return mongoose.connection;
}
