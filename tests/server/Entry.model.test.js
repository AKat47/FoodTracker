// @vitest-environment node
import { describe, it, expect } from "vitest";
import mongoose from "mongoose";
import { Entry } from "../../server/models/Entry.js";

// Pure schema tests: validateSync / toJSON never touch a database.
const valid = { category: "Eat Outside", member: "Dad", item: "  Dosa  ", amount: 50, date: "2024-01-01" };

describe("Entry model", () => {
  it("accepts a valid entry, trims item, and defaults note", () => {
    const doc = new Entry(valid);
    expect(doc.validateSync()).toBeUndefined();
    expect(doc.item).toBe("Dosa");
    expect(doc.note).toBe("");
  });

  it("rejects unknown categories, negative amounts and missing fields", () => {
    const err = new Entry({ category: "Snacks", amount: -1 }).validateSync();
    expect(Object.keys(err.errors).sort()).toEqual(["amount", "category", "date", "item", "member"]);
  });

  it("serialises _id as id and hides __v", () => {
    const doc = new Entry(valid);
    const json = doc.toJSON();
    expect(json.id).toBe(doc._id.toString());
    expect(json).not.toHaveProperty("_id");
    expect(json).not.toHaveProperty("__v");
  });

  it("is not connected to any database", () => {
    expect(mongoose.connection.readyState).toBe(0);
  });
});

describe("Entry model limits", () => {
  it("requires dates in YYYY-MM-DD form", () => {
    const err = new Entry({ ...valid, date: "01/02/2024" }).validateSync();
    expect(Object.keys(err.errors)).toEqual(["date"]);
  });

  it("caps the length of free-text fields", () => {
    const err = new Entry({ ...valid, item: "x".repeat(201), note: "y".repeat(1001), member: "z".repeat(51) }).validateSync();
    expect(Object.keys(err.errors).sort()).toEqual(["item", "member", "note"]);
  });
});
