import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  fetchEntries,
  createEntry,
  updateEntry,
  deleteEntry,
  fetchStats,
  scanReceipt,
} from "../../src/api/mongoApi";
import { setAccessKey, getAccessKey } from "../../src/api/accessKey";

function mockFetch(body, { ok = true, status = 200 } = {}) {
  const fn = vi.fn().mockResolvedValue({ ok, status, json: () => Promise.resolve(body) });
  vi.stubGlobal("fetch", fn);
  return fn;
}

beforeEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("mongoApi", () => {
  it("fetchEntries GETs /api/entries with no query string by default", async () => {
    const f = mockFetch([{ id: "1" }]);
    await expect(fetchEntries()).resolves.toEqual([{ id: "1" }]);
    expect(f).toHaveBeenCalledWith("/api/entries", expect.objectContaining({
      headers: { "Content-Type": "application/json" },
    }));
  });

  it("fetchEntries encodes category and member filters", async () => {
    const f = mockFetch([]);
    await fetchEntries({ category: "Eat Outside", member: "Dad" });
    expect(f.mock.calls[0][0]).toBe("/api/entries?category=Eat+Outside&member=Dad");
  });

  it("createEntry POSTs a JSON body", async () => {
    const f = mockFetch({ id: "new" });
    const entry = { item: "Dosa", amount: 50 };
    await createEntry(entry);
    const [url, opts] = f.mock.calls[0];
    expect(url).toBe("/api/entries");
    expect(opts.method).toBe("POST");
    expect(JSON.parse(opts.body)).toEqual(entry);
  });

  it("updateEntry PUTs to /api/entries/:id", async () => {
    const f = mockFetch({ id: "x" });
    await updateEntry("x", { item: "Tea" });
    const [url, opts] = f.mock.calls[0];
    expect(url).toBe("/api/entries/x");
    expect(opts.method).toBe("PUT");
    expect(JSON.parse(opts.body)).toEqual({ item: "Tea" });
  });

  it("deleteEntry sends DELETE", async () => {
    const f = mockFetch({ success: true });
    await deleteEntry("abc");
    expect(f).toHaveBeenCalledWith("/api/entries/abc", expect.objectContaining({ method: "DELETE" }));
  });

  it("fetchStats hits the summary endpoint", async () => {
    const f = mockFetch({ grandTotal: 0 });
    await fetchStats();
    expect(f.mock.calls[0][0]).toBe("/api/entries/stats/summary");
  });

  it("throws the server-provided error message on non-OK responses", async () => {
    mockFetch({ error: "Validation failed" }, { ok: false, status: 400 });
    await expect(createEntry({})).rejects.toThrow("Validation failed");
  });

  it("falls back to a status-based message when the server gives none", async () => {
    mockFetch({}, { ok: false, status: 503 });
    await expect(fetchEntries()).rejects.toThrow("Request failed (503)");
  });

  it("sends the stored family access key in the X-Access-Key header", async () => {
    setAccessKey("  family-key  ");
    expect(getAccessKey()).toBe("family-key");
    const f = mockFetch([]);
    await fetchEntries();
    expect(f.mock.calls[0][1].headers).toEqual({
      "Content-Type": "application/json",
      "X-Access-Key": "family-key",
    });
  });

  it("clearing the key stops sending the header", async () => {
    setAccessKey("k");
    setAccessKey("");
    const f = mockFetch([]);
    await fetchEntries();
    expect(f.mock.calls[0][1].headers).not.toHaveProperty("X-Access-Key");
  });

  it("attaches the HTTP status to thrown errors", async () => {
    mockFetch({ error: "Access key missing or incorrect" }, { ok: false, status: 401 });
    await expect(fetchEntries()).rejects.toMatchObject({ status: 401, message: "Access key missing or incorrect" });
  });

  it("scanReceipt POSTs the photo to /api/scan with the access key", async () => {
    setAccessKey("k");
    const f = mockFetch({ merchant: "Cafe", total: 90, items: [] });
    await expect(scanReceipt({ image: "QUJD", mediaType: "image/jpeg" })).resolves.toMatchObject({ merchant: "Cafe" });
    expect(f.mock.calls[0][0]).toBe("/api/scan");
    expect(f.mock.calls[0][1]).toMatchObject({ method: "POST", headers: { "X-Access-Key": "k" } });
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({ image: "QUJD", mediaType: "image/jpeg" });
  });

  it("gives a status error, not a JSON error, when the host returns an HTML error page", async () => {
    const fn = vi.fn().mockResolvedValue({ ok: false, status: 504, json: () => Promise.reject(new SyntaxError("Unexpected token <")) });
    vi.stubGlobal("fetch", fn);
    await expect(fetchEntries()).rejects.toMatchObject({ status: 504, message: "Request failed (504)" });
  });
});
