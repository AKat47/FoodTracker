import { MEMBERS }         from "../../constants";
import { formatCurrency }  from "../../utils";

export function GrandTotalCard({ total, count }) {
  return (
    <div className="grand-total-card">
      <div className="gt-inner">
        <div className="gt-label">All-time total</div>
        <div className="gt-amount">{formatCurrency(total)}</div>
        <div className="gt-sub">
          {count} entries · {MEMBERS.length - 1} family members
        </div>
      </div>
    </div>
  );
}
