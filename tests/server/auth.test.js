// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import express from "express";
import request from "supertest";

// No database: the connection helper and the model are mocked.
vi.mock("../../server/db.js", () => ({ connectServerless: vi.fn().mockResolvedValue() }));
vi.mock("../../server/models/Entry.js", () => ({
  Entry: { find: vi.fn(), findById: vi.fn(), create: vi.fn(), findByIdAndUpdate: vi.fn(), findByIdAndDelete: vi.fn(), aggregate: vi.fn() },
}));

import { requireAccessKey } from "../../server/middleware/auth.js";
import { connectServerless } from "../../server/db.js";
import { Entry } from "../../server/models/Entry.js";
import app from "../../api/index.js";

const KEY = "test-family-key-123";

function appWith(options) {
  const a = express();
  a.get("/x", requireAccessKey(options), (_req, res) => res.json({ ok: true }));
  return a;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.unstubAllEnvs());

describe("requireAccessKey", () => {
  it("accepts the correct key", async () => {
    const res = await request(appWith({ key: KEY })).get("/x").set("X-Access-Key", KEY);
    expect(res.status).toBe(200);
  });

  it("rejects a missing or wrong key with 401", async () => {
    expect((await request(appWith({ key: KEY })).get("/x")).status).toBe(401);
    const res = await request(appWith({ key: KEY })).get("/x").set("X-Access-Key", "nope");
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("Access key missing or incorrect");
  });

  it("fails closed with 503 when no key is configured", async () => {
    vi.stubEnv("APP_ACCESS_KEY", "");
    const res = await request(appWith()).get("/x").set("X-Access-Key", "anything");
    expect(res.status).toBe(503);
  });

  it("can be left open when no key is configured (local dev only)", async () => {
    vi.stubEnv("APP_ACCESS_KEY", "");
    expect((await request(appWith({ allowWhenUnset: true })).get("/x")).status).toBe(200);
  });

  it("reads APP_ACCESS_KEY from the environment per request", async () => {
    vi.stubEnv("APP_ACCESS_KEY", KEY);
    expect((await request(appWith()).get("/x").set("X-Access-Key", KEY)).status).toBe(200);
  });
});

describe("Vercel function (api/index.js)", () => {
  it("refuses /api/entries without the key and never touches the database", async () => {
    vi.stubEnv("APP_ACCESS_KEY", KEY);
    const res = await request(app).get("/api/entries");
    expect(res.status).toBe(401);
    expect(connectServerless).not.toHaveBeenCalled();
    expect(Entry.find).not.toHaveBeenCalled();
  });

  it("refuses writes without the key", async () => {
    vi.stubEnv("APP_ACCESS_KEY", KEY);
    expect((await request(app).post("/api/entries").send({ item: "x" })).status).toBe(401);
    expect((await request(app).delete("/api/entries/abc")).status).toBe(401);
    expect(Entry.create).not.toHaveBeenCalled();
    expect(Entry.findByIdAndDelete).not.toHaveBeenCalled();
  });

  it("serves /api/entries with the key", async () => {
    vi.stubEnv("APP_ACCESS_KEY", KEY);
    Entry.find.mockReturnValue({ sort: vi.fn().mockResolvedValue([{ id: "1" }]) });
    const res = await request(app).get("/api/entries").set("X-Access-Key", KEY);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ id: "1" }]);
  });

  it("fails closed with 503 when APP_ACCESS_KEY is not set", async () => {
    vi.stubEnv("APP_ACCESS_KEY", "");
    expect((await request(app).get("/api/entries")).status).toBe(503);
  });

  it("keeps /api/health public", async () => {
    vi.stubEnv("APP_ACCESS_KEY", KEY);
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("sends no CORS allow-origin header to other sites by default", async () => {
    vi.stubEnv("APP_ACCESS_KEY", KEY);
    const res = await request(app).get("/api/health").set("Origin", "https://evil.example");
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("rejects oversized request bodies", async () => {
    vi.stubEnv("APP_ACCESS_KEY", KEY);
    const res = await request(app)
      .post("/api/entries")
      .set("X-Access-Key", KEY)
      .send({ item: "x".repeat(50_000) });
    expect(res.status).toBe(413);
    expect(Entry.create).not.toHaveBeenCalled();
  });
});
