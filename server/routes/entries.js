import { Router } from "express";
import { Entry }  from "../models/Entry.js";

const router = Router();

const STRING_FIELDS = ["category", "member", "item", "date", "note"];

/** Reject a request with a 400 that the central error handler understands. */
function badRequest(message) {
  return Object.assign(new Error(message), { status: 400 });
}

const MAX_ITEMS = 100;

/**
 * Bill line items must be plain { name, quantity, amount } objects. Anything
 * else (operators, extra keys, nested objects) is dropped or refused.
 */
function pickItems(items) {
  if (items === undefined) return undefined;
  if (!Array.isArray(items)) throw badRequest("items must be an array");
  if (items.length > MAX_ITEMS) throw badRequest(`a bill can have at most ${MAX_ITEMS} items`);
  return items.map((it, i) => {
    if (!it || typeof it !== "object" || Array.isArray(it)) throw badRequest(`items[${i}] must be an object`);
    const { name, quantity = 1, amount = 0 } = it;
    if (typeof name !== "string") throw badRequest(`items[${i}].name must be a string`);
    for (const [key, value] of [["quantity", quantity], ["amount", amount]]) {
      if (typeof value !== "number" || !Number.isFinite(value)) throw badRequest(`items[${i}].${key} must be a number`);
    }
    return { name, quantity, amount };
  });
}

/**
 * Pick the editable fields from a request body and make sure each one is a
 * plain value. Objects/arrays are refused so a body such as
 * { "member": { "$gt": "" } } can never reach Mongoose as a query operator.
 */
function pickEntryFields(body = {}) {
  const { category, member, item, amount, date, note, items } = body ?? {};
  const fields = { category, member, item, amount, date, note, items: pickItems(items) };
  for (const name of STRING_FIELDS) {
    if (fields[name] !== undefined && typeof fields[name] !== "string") {
      throw badRequest(`${name} must be a string`);
    }
  }
  if (amount !== undefined && typeof amount !== "number" && typeof amount !== "string") {
    throw badRequest("amount must be a number");
  }
  return fields;
}

/** Query-string filters must be single strings (no arrays or nested objects). */
function stringFilter(value, name) {
  if (value === undefined || value === "") return undefined;
  if (typeof value !== "string") throw badRequest(`${name} filter must be a single string`);
  return value;
}

// ── GET /api/entries ─────────────────────────────────────────────────────────
// Returns all entries sorted newest date first.
// Optional query params: ?category=...  ?member=...
router.get("/", async (req, res, next) => {
  try {
    const filter   = {};
    const category = stringFilter(req.query.category, "category");
    const member   = stringFilter(req.query.member,   "member");
    if (category) filter.category = category;
    if (member)   filter.member   = member;

    const entries = await Entry
      .find(filter)
      .sort({ date: -1, createdAt: -1 });

    res.json(entries);
  } catch (err) {
    next(err);
  }
});

// ── GET /api/entries/:id ─────────────────────────────────────────────────────
router.get("/:id", async (req, res, next) => {
  try {
    const entry = await Entry.findById(req.params.id);
    if (!entry) return res.status(404).json({ error: "Entry not found" });
    res.json(entry);
  } catch (err) {
    next(err);
  }
});

// ── POST /api/entries ────────────────────────────────────────────────────────
// Create a new entry. Body: { category, member, item, amount, date, note }
router.post("/", async (req, res, next) => {
  try {
    const entry = await Entry.create(pickEntryFields(req.body));
    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
});

// ── PUT /api/entries/:id ─────────────────────────────────────────────────────
// Replace all editable fields of an existing entry.
router.put("/:id", async (req, res, next) => {
  try {
    const entry = await Entry.findByIdAndUpdate(
      req.params.id,
      pickEntryFields(req.body),
      { returnDocument: "after", runValidators: true }
    );
    if (!entry) return res.status(404).json({ error: "Entry not found" });
    res.json(entry);
  } catch (err) {
    next(err);
  }
});

// ── DELETE /api/entries/:id ──────────────────────────────────────────────────
router.delete("/:id", async (req, res, next) => {
  try {
    const entry = await Entry.findByIdAndDelete(req.params.id);
    if (!entry) return res.status(404).json({ error: "Entry not found" });
    res.json({ success: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/entries/stats/summary ──────────────────────────────────────────
// Aggregated totals by category and member.
router.get("/stats/summary", async (req, res, next) => {
  try {
    const [byCategory, byMember] = await Promise.all([
      Entry.aggregate([
        { $group: { _id: "$category", total: { $sum: "$amount" }, count: { $sum: 1 } } },
        { $sort:  { total: -1 } },
      ]),
      Entry.aggregate([
        { $group: { _id: "$member",   total: { $sum: "$amount" }, count: { $sum: 1 } } },
        { $sort:  { total: -1 } },
      ]),
    ]);

    const grandTotal = await Entry.aggregate([
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]);

    res.json({
      grandTotal: grandTotal[0]?.total  ?? 0,
      totalCount: grandTotal[0]?.count  ?? 0,
      byCategory: byCategory.map((r) => ({ category: r._id, total: r.total, count: r.count })),
      byMember:   byMember.map((r)   => ({ member:   r._id, total: r.total, count: r.count })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
