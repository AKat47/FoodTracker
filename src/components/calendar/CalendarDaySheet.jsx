import { EMOJI_MAP }              from "../../constants";
import { formatCurrency, formatDate } from "../../utils";

export function CalendarDaySheet({ date, entries }) {
  if (!date) return null;
  const total = entries.reduce((s, e) => s + Number(e.amount), 0);

  return (
    <div className="cal-day-sheet">
      <div className="cal-day-sheet-header">
        <div className="cal-day-sheet-date">{formatDate(date)}</div>
        <div className="cal-day-sheet-total">{formatCurrency(total)}</div>
      </div>
      {entries.length === 0 ? (
        <div className="cal-day-sheet-empty">No entries logged this day</div>
      ) : (
        <div className="cal-day-sheet-list">
          {entries.map((e) => (
            <div key={e.id} className="cal-day-sheet-row">
              <span className="cal-day-sheet-emoji">{EMOJI_MAP[e.category]}</span>
              <span className="cal-day-sheet-item">{e.item}</span>
              <span className="cal-day-sheet-amount">{formatCurrency(e.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
