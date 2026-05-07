import { StatRow } from "./StatRow";

export function StatSection({ title, rows }) {
  return (
    <div className="stats-section">
      <div className="stats-title">{title}</div>
      {rows.map((r) => (
        <StatRow key={r.key} {...r} />
      ))}
    </div>
  );
}
