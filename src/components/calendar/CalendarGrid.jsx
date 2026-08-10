import { toISODate } from "../../utils";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

export function CalendarGrid({ year, month, byDate, todayISO, selectedDate, onSelect }) {
  const firstOfMonth = new Date(year, month, 1);
  const startOffset  = firstOfMonth.getDay();
  const daysInMonth  = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(new Date(year, month, day));

  return (
    <div className="cal-grid">
      <div className="cal-weekdays">
        {WEEKDAYS.map((w, i) => (
          <div key={i} className="cal-weekday">{w}</div>
        ))}
      </div>
      <div className="cal-days">
        {cells.map((d, i) => {
          if (!d) return <div key={i} className="cal-day empty" />;

          const iso        = toISODate(d);
          const hasEntries = Boolean(byDate[iso]?.length);
          const isToday    = iso === todayISO;
          const isSelected = iso === selectedDate;
          const isFuture   = iso > todayISO;

          return (
            <button
              key={i}
              className={
                "cal-day" +
                (isToday ? " today" : "") +
                (isSelected ? " selected" : "") +
                (hasEntries ? " has-entries" : "") +
                (isFuture ? " future" : "")
              }
              onClick={() => onSelect(iso)}
            >
              <span className="cal-day-num">{d.getDate()}</span>
              {hasEntries && <span className="cal-day-dot" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
