// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";

// The Mongoose model is fully mocked: no database is ever touched.
vi.mock("../../server/models/Entry.js", () => ({
  Entry: {
    find:              vi.fn(),
    findById:          vi.fn(),
    create:            vi.fn(),
    findByIdAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(),
    aggregate:         vi.fn(),
  },
}));

import { Entry } from "../../server/models/Entry.js";
import entriesRouter from "../../server/routes/entries.js";
import { errorHandler } from "../../server/middleware/errorHandler.js";

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/entries", entriesRouter);
  app.use(errorHandler);
  return app;
}

const body = { category: "Eat Outside", member: "Dad", item: "Dosa", amount: 50, date: "2024-01-01", note: "" };

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("GET /api/entries", () => {
  it("returns entries sorted newest first", async () => {
    const sort = vi.fn().mockResolvedValue([{ id: "1" }]);
    Entry.find.mockReturnValue({ sort });
    const res = await request(makeApp()).get("/api/entries");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ id: "1" }]);
    expect(Entry.find).toHaveBeenCalledWith({});
    expect(sort).toHaveBeenCalledWith({ date: -1, createdAt: -1 });
  });

  it("applies category and member filters", async () => {
    Entry.find.mockReturnValue({ sort: vi.fn().mockResolvedValue([]) });
    await request(makeApp()).get("/api/entries?category=Order+In&member=Mom");
    expect(Entry.find).toHaveBeenCalledWith({ category: "Order In", member: "Mom" });
  });
});

describe("GET /api/entries/:id", () => {
  it("returns the entry", async () => {
    Entry.findById.mockResolvedValue({ id: "abc" });
    const res = await request(makeApp()).get("/api/entries/abc");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: "abc" });
  });

  it("404s when missing", async () => {
    Entry.findById.mockResolvedValue(null);
    const res = await request(makeApp()).get("/api/entries/abc");
    expect(res.status).toBe(404);
    expect(res.body.error).toBe("Entry not found");
  });

  it("maps CastError to 400 Invalid entry ID", async () => {
    Entry.findById.mockRejectedValue(Object.assign(new Error("cast"), { name: "CastError" }));
    const res = await request(makeApp()).get("/api/entries/not-an-id");
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Invalid entry ID");
  });
});

describe("POST /api/entries", () => {
  it("creates with only whitelisted fields and returns 201", async () => {
    Entry.create.mockResolvedValue({ id: "new", ...body });
    const res = await request(makeApp()).post("/api/entries").send({ ...body, _id: "hack", extra: 1 });
    expect(res.status).toBe(201);
    expect(Entry.create).toHaveBeenCalledWith(body);
    expect(res.body.id).toBe("new");
  });

  it("maps ValidationError to 400 with details", async () => {
    const err = Object.assign(new Error("bad"), {
      name: "ValidationError",
      errors: { item: { message: "item is required" }, amount: { message: "amount too low" } },
    });
    Entry.create.mockRejectedValue(err);
    const res = await request(makeApp()).post("/api/entries").send({});
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Validation failed", details: ["item is required", "amount too low"] });
  });
});

describe("bill items", () => {
  const items = [
    { name: "Masala Dosa", quantity: 2, amount: 160 },
    { name: "Filter Coffee", quantity: 2, amount: 70 },
  ];

  it("saves items with only name, quantity and amount", async () => {
    Entry.create.mockResolvedValue({ id: "new" });
    const res = await request(makeApp()).post("/api/entries").send({
      ...body,
      items: [{ ...items[0], _id: "x", $where: "1" }, { name: "Filter Coffee", quantity: 2, amount: 70 }],
    });
    expect(res.status).toBe(201);
    expect(Entry.create).toHaveBeenCalledWith({ ...body, items });
  });

  it("defaults a missing quantity to 1 and amount to 0", async () => {
    Entry.create.mockResolvedValue({ id: "new" });
    await request(makeApp()).post("/api/entries").send({ ...body, items: [{ name: "Water" }] });
    expect(Entry.create).toHaveBeenCalledWith({ ...body, items: [{ name: "Water", quantity: 1, amount: 0 }] });
  });

  it.each([
    ["not an array",     { name: "x" }],
    ["a non-object row", ["Dosa"]],
    ["a non-string name", [{ name: { $gt: "" } }]],
    ["a string amount",  [{ name: "Dosa", amount: "160" }]],
    ["too many rows",    Array.from({ length: 101 }, () => ({ name: "x" }))],
  ])("rejects %s with 400", async (_label, bad) => {
    const res = await request(makeApp()).post("/api/entries").send({ ...body, items: bad });
    expect(res.status).toBe(400);
    expect(Entry.create).not.toHaveBeenCalled();
  });
});

describe("PUT /api/entries/:id", () => {
  it("updates with validators and returns the new document", async () => {
    Entry.findByIdAndUpdate.mockResolvedValue({ id: "abc", ...body });
    const res = await request(makeApp()).put("/api/entries/abc").send(body);
    expect(res.status).toBe(200);
    expect(Entry.findByIdAndUpdate).toHaveBeenCalledWith("abc", body, { returnDocument: "after", runValidators: true });
  });

  it("404s when missing", async () => {
    Entry.findByIdAndUpdate.mockResolvedValue(null);
    const res = await request(makeApp()).put("/api/entries/abc").send(body);
    expect(res.status).toBe(404);
  });
});

describe("DELETE /api/entries/:id", () => {
  it("deletes and echoes the id", async () => {
    Entry.findByIdAndDelete.mockResolvedValue({ id: "abc" });
    const res = await request(makeApp()).delete("/api/entries/abc");
    expect(res.body).toEqual({ success: true, id: "abc" });
  });

  it("404s when missing", async () => {
    Entry.findByIdAndDelete.mockResolvedValue(null);
    const res = await request(makeApp()).delete("/api/entries/abc");
    expect(res.status).toBe(404);
  });
});

describe("GET /api/entries/stats/summary", () => {
  // `/:id` does not match paths containing a slash, so this route is reachable
  // even though it is registered after `/:id`.
  it("returns grand totals and per-category/member breakdowns", async () => {
    Entry.aggregate
      .mockResolvedValueOnce([{ _id: "Order In", total: 450, count: 2 }])
      .mockResolvedValueOnce([{ _id: "Mom", total: 300, count: 1 }])
      .mockResolvedValueOnce([{ _id: null, total: 500, count: 3 }]);
    const res = await request(makeApp()).get("/api/entries/stats/summary");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      grandTotal: 500,
      totalCount: 3,
      byCategory: [{ category: "Order In", total: 450, count: 2 }],
      byMember:   [{ member: "Mom", total: 300, count: 1 }],
    });
  });

  it("defaults totals to zero when there are no entries", async () => {
    Entry.aggregate.mockResolvedValue([]);
    const res = await request(makeApp()).get("/api/entries/stats/summary");
    expect(res.body).toEqual({ grandTotal: 0, totalCount: 0, byCategory: [], byMember: [] });
  });
});

describe("errorHandler", () => {
  it("uses err.status or 500 for generic errors", async () => {
    Entry.findById.mockRejectedValueOnce(Object.assign(new Error("teapot"), { status: 418 }));
    let res = await request(makeApp()).get("/api/entries/x");
    expect(res.status).toBe(418);
    expect(res.body.error).toBe("teapot");

    Entry.findById.mockRejectedValueOnce(new Error(""));
    res = await request(makeApp()).get("/api/entries/x");
    expect(res.status).toBe(500);
    expect(res.body.error).toBe("Internal server error");
  });
});

describe("input validation (query-operator injection)", () => {
  it("rejects object values in the body so they can't become Mongo operators", async () => {
    const res = await request(makeApp()).post("/api/entries").send({ ...body, member: { $ne: "" } });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("member must be a string");
    expect(Entry.create).not.toHaveBeenCalled();
  });

  it("rejects object values on update too", async () => {
    const res = await request(makeApp()).put("/api/entries/abc").send({ ...body, amount: { $gt: 0 } });
    expect(res.status).toBe(400);
    expect(Entry.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it("accepts a numeric string amount (as the forms send it)", async () => {
    Entry.create.mockResolvedValue({ id: "new" });
    const res = await request(makeApp()).post("/api/entries").send({ ...body, amount: "50" });
    expect(res.status).toBe(201);
  });

  it("rejects repeated query filters (which arrive as arrays)", async () => {
    const res = await request(makeApp()).get("/api/entries?member=Dad&member=Mom");
    expect(res.status).toBe(400);
    expect(Entry.find).not.toHaveBeenCalled();
  });

  it("does not turn bracket syntax into operators (Express 5 simple query parser)", async () => {
    Entry.find.mockReturnValue({ sort: vi.fn().mockResolvedValue([]) });
    await request(makeApp()).get("/api/entries?category[$ne]=x");
    expect(Entry.find).toHaveBeenCalledWith({});
  });
});

describe("errorHandler hides server internals", () => {
  it("returns a generic message for 5xx errors", async () => {
    Entry.findById.mockRejectedValueOnce(new Error("connect ECONNREFUSED cluster0.internal:27017"));
    const res = await request(makeApp()).get("/api/entries/x");
    expect(res.status).toBe(500);
    expect(res.body.error).toBe("Internal server error");
  });
});
