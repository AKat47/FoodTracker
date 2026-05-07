import mongoose from "mongoose";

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
