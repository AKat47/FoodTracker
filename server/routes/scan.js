import { Router } from "express";
import Anthropic from "@anthropic-ai/sdk";
import * as z from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

/**
 * POST /api/scan  { image: <base64>, mediaType: "image/jpeg" | ... }
 *
 * Sends one bill photo to Claude and returns what it read:
 *   { merchant, date, total, category, items: [{ name, quantity, amount }] }
 * The photo is not stored anywhere. Needs ANTHROPIC_API_KEY on the server;
 * without it the route answers 503 and the app falls back to manual entry.
 */

export const SCAN_MODEL = "claude-opus-5-6";

export const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

// The browser shrinks photos before sending; this cap (about 3.7 MB of image)
// stays under Vercel's 4.5 MB request limit.
export const MAX_IMAGE_CHARS = 5_000_000;

const CATEGORIES = ["Eat Outside", "Buy Outside", "Order In"];

export const ReceiptSchema = z.object({
  is_receipt: z.boolean().describe("false if the image is not a bill, receipt or invoice, or is unreadable"),
  merchant:   z.string().describe("Shop, restaurant or app name as printed; empty string if not visible"),
  date:       z.string().describe("Bill date as YYYY-MM-DD; empty string if not visible"),
  total:      z.number().describe("Final amount paid in rupees, after tax, discounts and tips; 0 if not visible"),
  category:   z.enum(CATEGORIES).describe(
    "Eat Outside = ate at a restaurant/cafe; Order In = delivery (Swiggy, Zomato, etc.); Buy Outside = anything else bought to take away"
  ),
  items: z.array(z.object({
    name:     z.string(),
    quantity: z.number(),
    amount:   z.number().describe("Line total in rupees for this item"),
  })).describe("Purchased line items only; not tax, service charge, discount or subtotal lines"),
});

const SYSTEM_PROMPT = `You read photos of Indian shop and restaurant bills for a family expense tracker.
Report only what is printed on the bill; do not guess missing values.
Dates on Indian bills are day-first: 03/04/26 means 3 April 2026.
Amounts are in rupees (₹, Rs, INR).`;

export class UnreadableBillError extends Error {
  constructor() {
    super("Couldn't read that bill. Try a clearer photo, or enter the details by hand.");
  }
}

/** Ask Claude to read one bill. Throws UnreadableBillError if it can't. */
export async function extractReceipt({ client, image, mediaType }) {
  const response = await client.beta.messages.parse({
    model: SCAN_MODEL,
    max_tokens: 16000,
    output_config: { effort: "low", format: betaZodOutputFormat(ReceiptSchema) },
    // If a safety classifier declines, let the API retry on its recommended model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM_PROMPT,
    messages: [{
      role: "user",
      content: [
        { type: "image", source: { type: "base64", media_type: mediaType, data: image } },
        { type: "text",  text: "Read this bill." },
      ],
    }],
  });

  if (response.stop_reason !== "end_turn" || !response.parsed_output) {
    console.error("[Scan] No usable output, stop_reason:", response.stop_reason);
    throw new UnreadableBillError();
  }
  return response.parsed_output;
}

let sharedClient;
function defaultClient() {
  sharedClient ??= new Anthropic(); // reads ANTHROPIC_API_KEY
  return sharedClient;
}

/** Keep only what the form needs, in the shapes the Entry model accepts. */
export function toScanResult(receipt) {
  return {
    merchant: receipt.merchant.trim(),
    date:     /^\d{4}-\d{2}-\d{2}$/.test(receipt.date) ? receipt.date : "",
    total:    receipt.total > 0 ? Math.round(receipt.total * 100) / 100 : null,
    category: receipt.category,
    items:    receipt.items
      .filter((i) => i.name.trim())
      .map((i) => ({ name: i.name.trim(), quantity: i.quantity, amount: i.amount })),
  };
}

/**
 * Build the router. Tests pass `extract` (a fake) so no request reaches the
 * Claude API; in the app it defaults to extractReceipt with a shared client.
 */
export function makeScanRouter({ extract, isConfigured } = {}) {
  const router = Router();
  const configured = isConfigured ?? (() => Boolean(process.env.ANTHROPIC_API_KEY));
  const run = extract ?? ((args) => extractReceipt({ client: defaultClient(), ...args }));

  router.post("/", async (req, res, next) => {
    try {
      if (!configured()) {
        return res.status(503).json({ error: "Bill scanning is not set up on the server (ANTHROPIC_API_KEY)" });
      }

      const { image, mediaType } = req.body ?? {};
      if (typeof image !== "string" || !image || !/^[A-Za-z0-9+/=]+$/.test(image)) {
        return res.status(400).json({ error: "image must be a base64 string" });
      }
      if (image.length > MAX_IMAGE_CHARS) {
        return res.status(413).json({ error: "Photo is too large" });
      }
      if (!MEDIA_TYPES.includes(mediaType)) {
        return res.status(400).json({ error: `mediaType must be one of ${MEDIA_TYPES.join(", ")}` });
      }

      const receipt = await run({ image, mediaType });
      if (!receipt.is_receipt) {
        return res.status(422).json({ error: "That doesn't look like a bill. Try a clearer photo." });
      }
      res.json(toScanResult(receipt));
    } catch (err) {
      if (err instanceof UnreadableBillError) {
        return res.status(422).json({ error: err.message });
      }
      if (err instanceof Anthropic.RateLimitError) {
        return res.status(429).json({ error: "Too many scans right now. Try again in a minute." });
      }
      if (err instanceof Anthropic.APIError) {
        console.error("[Scan] Claude API error", err.status, err.message);
        return res.status(502).json({ error: "The bill reader is unavailable. Enter the details by hand." });
      }
      next(err);
    }
  });

  return router;
}
