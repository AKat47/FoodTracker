import { formatCurrency } from "../../utils";
import { SyncBadge } from "./SyncBadge";

export function AppHeader({ grandTotal, syncStatus, onRefresh }) {
  return (
    <div className="header-top">
      <div className="header-logo-row">
        <div className="header-logo-box">🍽️</div>
        <div>
          <div className="header-title">Family Food Tracker</div>
          <SyncBadge status={syncStatus} onRefresh={onRefresh} />
        </div>
      </div>
      <div className="header-total">
        <div className="header-total-label">Total Spent</div>
        <div className="header-total-amount">{formatCurrency(grandTotal)}</div>
      </div>
    </div>
  );
}
