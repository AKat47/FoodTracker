import { formatCurrency } from "../../utils";

function Tile({ label, logged, total, spend }) {
  const pct = total ? Math.min(100, (logged / total) * 100) : 0;
  return (
    <div className="cal-tile">
      <div className="cal-tile-label">{label}</div>
      <div className="cal-tile-frac">
        {logged}<span className="cal-tile-of">/{total}</span>
      </div>
      <div className="cal-tile-bar-wrap">
        <div className="cal-tile-bar" style={{ width: `${pct}%` }} />
      </div>
      <div className="cal-tile-spend">{formatCurrency(spend)}</div>
    </div>
  );
}

export function CalendarSummaryStrip({ week, month, year }) {
  return (
    <div className="cal-summary-strip">
      <Tile label="This Week"  logged={week.logged}  total={week.total}  spend={week.spend} />
      <Tile label="This Month" logged={month.logged} total={month.total} spend={month.spend} />
      <Tile label="This Year"  logged={year.logged}  total={year.total}  spend={year.spend} />
    </div>
  );
}
