import { formatCurrency } from "../../utils";

export function StatRow({ icon, name, count, total, pct, barColor }) {
  return (
    <div className="stat-card">
      <div className="stat-icon" style={{ background: barColor + "22" }}>
        {icon}
      </div>
      <div className="stat-body">
        <div className="stat-name">{name}</div>
        <div className="stat-count">{count} {count === 1 ? "entry" : "entries"}</div>
        <div className="stat-bar-wrap">
          <div className="stat-bar" style={{ width: `${pct}%`, background: barColor }} />
        </div>
      </div>
      <div className="stat-amount">{formatCurrency(total)}</div>
    </div>
  );
}
