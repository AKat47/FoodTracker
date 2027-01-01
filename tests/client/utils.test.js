import { describe, it, expect } from "vitest";
import {
  formatCurrency,
  formatDate,
  groupByDate,
  toISODate,
  startOfWeek,
  dayOfYear,
} from "../../src/utils";

describe("formatCurrency", () => {
  it("formats numbers with a rupee sign and two decimals", () => {
    expect(formatCurrency(12.5)).toBe("₹12.50");
    expect(formatCurrency(1000)).toBe("₹1000.00");
  });

  it("accepts numeric strings", () => {
    expect(formatCurrency("7.456")).toBe("₹7.46");
  });

  it("treats null/undefined/0 as zero", () => {
    expect(formatCurrency(undefined)).toBe("₹0.00");
    expect(formatCurrency(null)).toBe("₹0.00");
    expect(formatCurrency(0)).toBe("₹0.00");
  });
});

describe("formatDate", () => {
  it("renders weekday, month and day for an ISO date", () => {
    const out = formatDate("2024-01-01"); // a Monday
    expect(out).toMatch(/Mon/);
    expect(out).toMatch(/Jan/);
    expect(out).toMatch(/\b1\b/);
  });

  it("does not shift the day across timezones (uses midday)", () => {
    expect(formatDate("2024-03-31")).toMatch(/\b31\b/);
  });
});

describe("groupByDate", () => {
  it("groups entries by their date while preserving order", () => {
    const a = { id: "a", date: "2024-01-01" };
    const b = { id: "b", date: "2024-01-02" };
    const c = { id: "c", date: "2024-01-01" };
    expect(groupByDate([a, b, c])).toEqual({
      "2024-01-01": [a, c],
      "2024-01-02": [b],
    });
  });

  it("returns an empty object for no entries", () => {
    expect(groupByDate([])).toEqual({});
  });
});

describe("toISODate", () => {
  it("formats a local date as YYYY-MM-DD with zero padding", () => {
    expect(toISODate(new Date(2024, 0, 5))).toBe("2024-01-05");
    expect(toISODate(new Date(2024, 11, 31, 23, 59))).toBe("2024-12-31");
  });
});

describe("startOfWeek", () => {
  it("returns the Sunday at local midnight of the containing week", () => {
    const wed = new Date(2024, 0, 10, 15, 30); // Wed Jan 10 2024
    const sun = startOfWeek(wed);
    expect(toISODate(sun)).toBe("2024-01-07");
    expect(sun.getHours()).toBe(0);
    expect(sun.getDay()).toBe(0);
  });

  it("returns the same day for a Sunday and crosses month boundaries", () => {
    expect(toISODate(startOfWeek(new Date(2024, 0, 7)))).toBe("2024-01-07");
    expect(toISODate(startOfWeek(new Date(2024, 1, 1)))).toBe("2024-01-28");
  });

  it("does not mutate its argument", () => {
    const d = new Date(2024, 0, 10);
    startOfWeek(d);
    expect(toISODate(d)).toBe("2024-01-10");
  });
});

describe("dayOfYear", () => {
  it("is 1-indexed", () => {
    expect(dayOfYear(new Date(2024, 0, 1))).toBe(1);
    expect(dayOfYear(new Date(2024, 1, 1))).toBe(32);
  });

  it("accounts for leap years", () => {
    expect(dayOfYear(new Date(2024, 11, 31))).toBe(366);
    expect(dayOfYear(new Date(2023, 11, 31))).toBe(365);
  });
});

import { itemsToNote } from "../../src/utils";

describe("itemsToNote", () => {
  it("lists items with quantities and whole-rupee amounts", () => {
    expect(itemsToNote([
      { name: "Masala Dosa", quantity: 2, amount: 140 },
      { name: "Coffee", quantity: 1, amount: 40.5 },
      { name: "Water", quantity: 1, amount: 0 },
    ])).toBe("2× Masala Dosa ₹140, Coffee ₹40.50, Water");
  });

  it("returns an empty note for no items and stays under the limit", () => {
    expect(itemsToNote([])).toBe("");
    const long = Array.from({ length: 200 }, (_, i) => ({ name: `Item ${i}`, quantity: 1, amount: 10 }));
    const note = itemsToNote(long);
    expect(note.length).toBe(1000);
    expect(note.endsWith("…")).toBe(true);
  });
});
