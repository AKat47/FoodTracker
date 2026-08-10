export function CalendarNav({ label, onPrev, onNext, onToday, disableNext }) {
  return (
    <div className="cal-nav">
      <button className="cal-nav-btn" onClick={onPrev} aria-label="Previous month">‹</button>
      <div className="cal-nav-label">{label}</div>
      <button
        className="cal-nav-btn"
        onClick={onNext}
        disabled={disableNext}
        aria-label="Next month"
      >
        ›
      </button>
      <button className="cal-today-btn" onClick={onToday}>Today</button>
    </div>
  );
}
