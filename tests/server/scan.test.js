// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import express from "express";
import request from "supertest";
import Anthropic from "@anthropic-ai/sdk";

vi.mock("../../server/db.js", () => ({ connectServerless: vi.fn().mockResolvedValue() }));

import {
  makeScanRouter, extractReceipt, toScanResult, UnreadableBillError,
  SCAN_MODEL, MAX_IMAGE_CHARS,
} from "../../server/routes/scan.js";
import app from "../../api/index.js";

const IMAGE = Buffer.from("fake-jpeg-bytes").toString("base64");

const receipt = (over = {}) => ({
  is_receipt: true,
  merchant:   " Hotel Saravana ",
  date:       "2026-12-31",
  total:      180.456,
  category:   "Eat Outside",
  items:      [
    { name: "Masala Dosa", quantity: 2, amount: 140 },
    { name: "  ",          quantity: 1, amount: 0 },
    { name: "Filter Coffee", quantity: 1, amount: 40 },
  ],
  ...over,
});

function scanApp(options) {
  const a = express();
  a.use(express.json({ limit: "6mb" }));
  a.use("/scan", makeScanRouter({ isConfigured: () => true, ...options }));
  return a;
}

beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

describe("POST /scan", () => {
  it("returns the cleaned-up reading of the bill", async () => {
    const extract = vi.fn().mockResolvedValue(receipt());
    const res = await request(scanApp({ extract })).post("/scan").send({ image: IMAGE, mediaType: "image/jpeg" });
    expect(res.status).toBe(200);
    expect(extract).toHaveBeenCalledWith({ image: IMAGE, mediaType: "image/jpeg" });
    expect(res.body).toEqual({
      merchant: "Hotel Saravana",
      date:     "2026-12-31",
      total:    180.46,
      category: "Eat Outside",
      items: [
        { name: "Masala Dosa",   quantity: 2, amount: 140 },
        { name: "Filter Coffee", quantity: 1, amount: 40 },
      ],
    });
  });

  it("answers 503 when no Anthropic key is configured", async () => {
    const extract = vi.fn();
    const res = await request(scanApp({ extract, isConfigured: () => false }))
      .post("/scan").send({ image: IMAGE, mediaType: "image/jpeg" });
    expect(res.status).toBe(503);
    expect(extract).not.toHaveBeenCalled();
  });

  it.each([
    [{ mediaType: "image/jpeg" },                          400],
    [{ image: 123, mediaType: "image/jpeg" },              400],
    [{ image: "not base64!", mediaType: "image/jpeg" },    400],
    [{ image: IMAGE, mediaType: "application/pdf" },       400],
    [{ image: "A".repeat(MAX_IMAGE_CHARS + 1), mediaType: "image/jpeg" }, 413],
  ])("rejects a bad request %#", async (body, status) => {
    const extract = vi.fn();
    const res = await request(scanApp({ extract })).post("/scan").send(body);
    expect(res.status).toBe(status);
    expect(extract).not.toHaveBeenCalled();
  });

  it("answers 422 when the photo is not a bill", async () => {
    const extract = vi.fn().mockResolvedValue(receipt({ is_receipt: false }));
    const res = await request(scanApp({ extract })).post("/scan").send({ image: IMAGE, mediaType: "image/png" });
    expect(res.status).toBe(422);
  });

  it("answers 422 when Claude gives no usable reading", async () => {
    const extract = vi.fn().mockRejectedValue(new UnreadableBillError());
    const res = await request(scanApp({ extract })).post("/scan").send({ image: IMAGE, mediaType: "image/png" });
    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/Couldn't read that bill/);
  });

  it("maps Claude API errors to friendly 429 / 502 answers", async () => {
    const rate = new Anthropic.RateLimitError(429, { type: "error" }, "rate limited", new Headers());
    const down = new Anthropic.InternalServerError(500, { type: "error" }, "boom", new Headers());
    for (const [err, status] of [[rate, 429], [down, 502]]) {
      const res = await request(scanApp({ extract: vi.fn().mockRejectedValue(err) }))
        .post("/scan").send({ image: IMAGE, mediaType: "image/jpeg" });
      expect(res.status).toBe(status);
      expect(res.body.error).not.toMatch(/boom/);
    }
  });
});

describe("toScanResult", () => {
  it("drops an unusable date and a zero total", () => {
    const r = toScanResult(receipt({ date: "31/12/2026", total: 0 }));
    expect(r.date).toBe("");
    expect(r.total).toBeNull();
  });
});

describe("extractReceipt", () => {
  const fakeClient = (response) => {
    const parse = vi.fn().mockResolvedValue(response);
    return { client: { beta: { messages: { parse } } }, parse };
  };

  it("sends the photo to the scan model and returns the parsed reading", async () => {
    const { client, parse } = fakeClient({ stop_reason: "end_turn", parsed_output: receipt() });
    const out = await extractReceipt({ client, image: IMAGE, mediaType: "image/jpeg" });
    expect(out.merchant).toBe(" Hotel Saravana ");

    const req = parse.mock.calls[0][0];
    expect(req.model).toBe(SCAN_MODEL);
    expect(req.fallbacks).toBe("default");
    expect(req.betas).toContain("server-side-fallback-2026-07-01");
    expect(req.output_config.format).toBeDefined();
    expect(req.messages[0].content[0]).toEqual({
      type: "image", source: { type: "base64", media_type: "image/jpeg", data: IMAGE },
    });
  });

  it.each(["refusal", "max_tokens", "schema_enforcement_failed"])(
    "throws UnreadableBillError on stop_reason %s",
    async (stop_reason) => {
      const { client } = fakeClient({ stop_reason, parsed_output: null });
      await expect(extractReceipt({ client, image: IMAGE, mediaType: "image/jpeg" }))
        .rejects.toBeInstanceOf(UnreadableBillError);
    }
  );
});

describe("Vercel function wiring", () => {
  it("requires the family access key on /api/scan", async () => {
    vi.stubEnv("APP_ACCESS_KEY", "k");
    const res = await request(app).post("/api/scan").send({ image: IMAGE, mediaType: "image/jpeg" });
    expect(res.status).toBe(401);
  });

  it("accepts a photo bigger than the 20kb limit used for entries", async () => {
    vi.stubEnv("APP_ACCESS_KEY", "k");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const big = "A".repeat(200_000);
    const res = await request(app).post("/api/scan").set("X-Access-Key", "k")
      .send({ image: big, mediaType: "image/jpeg" });
    // Reaches the route (which then reports scanning isn't configured), not a 413 from the body parser.
    expect(res.status).toBe(503);
  });
});
