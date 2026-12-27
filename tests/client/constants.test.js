import { describe, it, expect, vi, afterEach } from "vitest";
import { CATEGORIES, MEMBERS, EMOJI_MAP, COLORS, BLANK_FORM } from "../../src/constants";
import { toISODate } from "../../src/utils";

describe("constants", () => {
  it("every category has an emoji and a colour scheme", () => {
    for (const c of CATEGORIES) {
      expect(EMOJI_MAP[c]).toBeTruthy();
      expect(COLORS[c]).toEqual(expect.objectContaining({ bg: expect.any(String), accent: expect.any(String) }));
    }
  });

  it("'Everyone' is the first member (used as the no-filter value)", () => {
    expect(MEMBERS[0]).toBe("Everyone");
  });

  it("BLANK_FORM starts with a valid category and member and empty fields", () => {
    expect(CATEGORIES).toContain(BLANK_FORM.category);
    expect(MEMBERS).toContain(BLANK_FORM.member);
    expect(BLANK_FORM).toEqual(expect.objectContaining({ item: "", amount: "", note: "" }));
    expect(BLANK_FORM.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("BLANK_FORM default date", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.resetModules();
  });

  // BUG: src/constants/index.js computes BLANK_FORM.date with
  // `new Date().toISOString().split("T")[0]`, which is the UTC date, not the
  // user's local date. For users ahead of UTC (e.g. India, UTC+5:30) a new
  // entry added between local midnight and 05:30 defaults to *yesterday*.
  // It is also computed once at module load, so it goes stale if the app is
  // left open past midnight. The codebase already has `toISODate` for the
  // local-date conversion. Skipped until fixed; this asserts the intended
  // behaviour (run with TZ=Asia/Kolkata to reproduce).
  it.skip("defaults to the user's local calendar date", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2024, 0, 2, 1, 0)); // 01:00 local on Jan 2
    vi.resetModules();
    const { BLANK_FORM: fresh } = await import("../../src/constants");
    expect(fresh.date).toBe(toISODate(new Date(2024, 0, 2)));
  });
});
