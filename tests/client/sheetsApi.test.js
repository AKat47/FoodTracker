import { describe, it, expect } from "vitest";
import { rowToEntry, entryToRow } from "../../src/api/sheetsApi";

describe("rowToEntry", () => {
  it("maps a sheet row to an entry object", () => {
    expect(rowToEntry(["1", "2024-01-01", "Order In", "Mom", "Pizza", "250.5", "late"])).toEqual({
      id: "1", date: "2024-01-01", category: "Order In", member: "Mom",
      item: "Pizza", amount: 250.5, note: "late",
    });
  });

  it("defaults note to empty and non-numeric amounts to 0", () => {
    const e = rowToEntry([2, "2024-01-01", "Eat Outside", "Dad", "Tea", "abc"]);
    expect(e.id).toBe("2");
    expect(e.amount).toBe(0);
    expect(e.note).toBe("");
  });

  it("returns null for short, missing-id or missing-item rows", () => {
    expect(rowToEntry(null)).toBeNull();
    expect(rowToEntry(["1", "2024-01-01"])).toBeNull();
    expect(rowToEntry(["", "2024-01-01", "Order In", "Mom", "Pizza", "1"])).toBeNull();
    expect(rowToEntry(["1", "2024-01-01", "Order In", "Mom", "", "1"])).toBeNull();
  });
});

describe("entryToRow", () => {
  it("serialises an entry into sheet column order", () => {
    expect(entryToRow({
      id: 7, date: "2024-01-01", category: "Buy Outside", member: "Kid 1",
      item: "Chips", amount: 20, note: undefined,
    })).toEqual(["7", "2024-01-01", "Buy Outside", "Kid 1", "Chips", "20", ""]);
  });

  it("round-trips with rowToEntry", () => {
    const entry = { id: "9", date: "2024-02-02", category: "Order In", member: "Mom", item: "Biryani", amount: 300, note: "x" };
    expect(rowToEntry(entryToRow(entry))).toEqual(entry);
  });
});
