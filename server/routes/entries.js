import { Router } from "express";
import { Entry }  from "../models/Entry.js";

const router = Router();

// ── GET /api/entries ─────────────────────────────────────────────────────────
// Returns all entries sorted newest date first.
// Optional query params: ?category=...  ?member=...
router.get("/", async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.member)   filter.member   = req.query.member;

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
    const { category, member, item, amount, date, note } = req.body;
    const entry = await Entry.create({ category, member, item, amount, date, note });
    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
});

// ── PUT /api/entries/:id ─────────────────────────────────────────────────────
// Replace all editable fields of an existing entry.
router.put("/:id", async (req, res, next) => {
  try {
    const { category, member, item, amount, date, note } = req.body;
    const entry = await Entry.findByIdAndUpdate(
      req.params.id,
      { category, member, item, amount, date, note },
      { new: true, runValidators: true }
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
