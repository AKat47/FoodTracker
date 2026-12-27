import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  fetchEntries,
  createEntry,
  updateEntry,
  deleteEntry,
  fetchStats,
} from "../../src/api/mongoApi";

function mockFetch(body, { ok = true, status = 200 } = {}) {
  const fn = vi.fn().mockResolvedValue({ ok, status, json: () => Promise.resolve(body) });
  vi.stubGlobal("fetch", fn);
  return fn;
}

beforeEach(() => {
  vi.unstubAllGlobals();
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
});
