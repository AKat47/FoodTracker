import { createHash, timingSafeEqual } from "node:crypto";

/** Request header the browser app sends the shared family access key in. */
export const ACCESS_KEY_HEADER = "x-access-key";

// Hash both sides so timingSafeEqual always compares equal-length buffers and
// the comparison time does not leak the key's length or contents.
const digest = (value) => createHash("sha256").update(String(value)).digest();

/**
 * Require the shared access key (APP_ACCESS_KEY) on every request.
 *
 * - `key`            Expected key; defaults to process.env.APP_ACCESS_KEY,
 *                    read per request.
 * - `allowWhenUnset` If no key is configured, let requests through (used only
 *                    by the local dev server). Otherwise the API fails closed
 *                    with 503 so a deployment that forgot to set the key never
 *                    serves the family's data to anyone who asks.
 */
export function requireAccessKey({ key, allowWhenUnset = false } = {}) {
  return (req, res, next) => {
    const expected = key ?? process.env.APP_ACCESS_KEY;

    if (!expected) {
      if (allowWhenUnset) return next();
      return res.status(503).json({ error: "Server is not configured: APP_ACCESS_KEY is not set" });
    }

    const supplied = req.get(ACCESS_KEY_HEADER);
    if (!supplied || !timingSafeEqual(digest(supplied), digest(expected))) {
      return res.status(401).json({ error: "Access key missing or incorrect" });
    }

    next();
  };
}
