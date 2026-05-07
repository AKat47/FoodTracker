import { formatCurrency } from "../../utils";

export function SummaryStrip({ count, total }) {
  return (
    <div className="summary-strip">
      <div className="summary-count">{count} entries</div>
      <div className="summary-total">{formatCurrency(total)}</div>
    </div>
  );
}
