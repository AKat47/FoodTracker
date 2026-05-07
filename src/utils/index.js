/** Format a number as a dollar string: "$12.50" */
export const formatCurrency = (n) =>
  "$" + Number(n || 0).toFixed(2);

/** Format an ISO date string as "Mon, Jan 1" */
export const formatDate = (d) =>
  new Date(d + "T12:00:00").toLocaleDateString("en-US", {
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
