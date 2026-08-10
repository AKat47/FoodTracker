import { useMemo, useState } from "react";
import { groupByDate, toISODate, startOfWeek, dayOfYear } from "../../utils";
import { CalendarSummaryStrip } from "../calendar/CalendarSummaryStrip";
import { CalendarNav }          from "../calendar/CalendarNav";
import { CalendarGrid }         from "../calendar/CalendarGrid";
import { CalendarDaySheet }     from "../calendar/CalendarDaySheet";

const sumAmounts = (entries) => entries.reduce((s, e) => s + Number(e.amount), 0);

export function CalendarView({ entries }) {
  const today    = useMemo(() => new Date(), []);
  const todayISO = toISODate(today);

  const [cursor, setCursor]             = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(todayISO);

  const byDate       = useMemo(() => groupByDate(entries), [entries]);
  const loggedDates  = useMemo(() => new Set(Object.keys(byDate)), [byDate]);

  // ── This week (Sun-Sat containing today) ──
  const weekStart = startOfWeek(today);
  const weekDates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });
  const elapsedWeekDates = weekDates.filter((d) => toISODate(d) <= todayISO);
  const weekStats = {
    logged: elapsedWeekDates.filter((d) => loggedDates.has(toISODate(d))).length,
    total:  elapsedWeekDates.length,
    spend:  sumAmounts(elapsedWeekDates.flatMap((d) => byDate[toISODate(d)] || [])),
  };

  // ── This month (real current month, so far) ──
  const monthSoFarDates = Array.from(
    { length: today.getDate() },
    (_, i) => new Date(today.getFullYear(), today.getMonth(), i + 1)
  );
  const monthStats = {
    logged: monthSoFarDates.filter((d) => loggedDates.has(toISODate(d))).length,
    total:  monthSoFarDates.length,
    spend:  sumAmounts(monthSoFarDates.flatMap((d) => byDate[toISODate(d)] || [])),
  };

  // ── This year (so far) ──
  const yearPrefix   = String(today.getFullYear());
  const yearDatesSoFar = [...loggedDates].filter((iso) => iso.startsWith(yearPrefix) && iso <= todayISO);
  const yearStats = {
    logged: yearDatesSoFar.length,
    total:  dayOfYear(today),
    spend:  sumAmounts(yearDatesSoFar.flatMap((iso) => byDate[iso] || [])),
  };

  // ── Viewed month (the browsable calendar grid) ──
  const viewedYear  = cursor.getFullYear();
  const viewedMonth = cursor.getMonth();
  const daysInViewedMonth   = new Date(viewedYear, viewedMonth + 1, 0).getDate();
  const isCurrentViewedMonth = viewedYear === today.getFullYear() && viewedMonth === today.getMonth();
  const isFutureViewedMonth  = new Date(viewedYear, viewedMonth, 1) > new Date(today.getFullYear(), today.getMonth(), 1);
  const viewedElapsedDays    = isFutureViewedMonth ? 0 : isCurrentViewedMonth ? today.getDate() : daysInViewedMonth;
  const viewedLoggedDays = Array.from({ length: daysInViewedMonth }, (_, i) => i + 1)
    .filter((day) => loggedDates.has(toISODate(new Date(viewedYear, viewedMonth, day)))).length;

  const goToday = () => {
    setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(todayISO);
  };

  return (
    <div className="content">
      <CalendarSummaryStrip week={weekStats} month={monthStats} year={yearStats} />

      <div className="cal-panel">
        <CalendarNav
          label={cursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
          onPrev={() => setCursor(new Date(viewedYear, viewedMonth - 1, 1))}
          onNext={() => setCursor(new Date(viewedYear, viewedMonth + 1, 1))}
          onToday={goToday}
          disableNext={isCurrentViewedMonth}
        />
        <div className="cal-month-caption">
          {viewedLoggedDays} of {viewedElapsedDays || daysInViewedMonth} day
          {(viewedElapsedDays || daysInViewedMonth) === 1 ? "" : "s"} logged
          {isCurrentViewedMonth ? " so far" : ""}
        </div>
        <CalendarGrid
          year={viewedYear}
          month={viewedMonth}
          byDate={byDate}
          todayISO={todayISO}
          selectedDate={selectedDate}
          onSelect={setSelectedDate}
        />
      </div>

      <CalendarDaySheet date={selectedDate} entries={selectedDate ? byDate[selectedDate] || [] : []} />
    </div>
  );
}
