/** Format a number as a rupee string: "₹12.50" */
export const formatCurrency = (n) =>
  "₹" + Number(n || 0).toFixed(2);

/** Format an ISO date string as "Mon, Jan 1" */
export const formatDate = (d) =>
  new Date(d + "T12:00:00").toLocaleDateString("en-IN", {
    weekday: "short",
    month:   "short",
    day:     "numeric",
  });

/** Group an array of entries by their date field */
export const groupByDate = (arr) =>
  arr.reduce((acc, e) => {
    (acc[e.date] = acc[e.date] || []).push(e);
    return acc;
  }, {});

/** Convert a local Date to a "YYYY-MM-DD" string without any UTC shift */
export const toISODate = (d) => {
  const y   = d.getFullYear();
  const m   = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

/** Sunday-start Date for the week containing d */
export const startOfWeek = (d) => {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  copy.setDate(copy.getDate() - copy.getDay());
  return copy;
};

/** 1-indexed day-of-year for d */
export const dayOfYear = (d) => {
  const start = new Date(d.getFullYear(), 0, 1);
  return Math.floor((d - start) / 86400000) + 1;
};

/**
 * Turn scanned bill items into a note: "2× Masala Dosa ₹140, Filter Coffee ₹40".
 * Kept under the Entry note limit (1000 characters).
 */
export const itemsToNote = (items = [], max = 1000) => {
  const text = items
    .map((i) => `${i.quantity > 1 ? `${i.quantity}× ` : ""}${i.name}${i.amount ? ` ${formatCurrency(i.amount).replace(/\.00$/, "")}` : ""}`)
    .join(", ");
  return text.length <= max ? text : text.slice(0, max - 1) + "…";
};
