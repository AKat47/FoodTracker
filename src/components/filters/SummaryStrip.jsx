import { formatCurrency } from "../../utils";

export function SummaryStrip({ count, total }) {
  return (
    <div className="summary-strip">
      <div className="summary-count">{count} {count === 1 ? "entry" : "entries"}</div>
      <div className="summary-total">{formatCurrency(total)}</div>
    </div>
  );
}
