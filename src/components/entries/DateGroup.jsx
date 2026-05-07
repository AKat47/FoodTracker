import { formatCurrency, formatDate } from "../../utils";
import { EntryCard }                  from "./EntryCard";

export function DateGroup({ date, entries, onEdit, onDelete, deletingId }) {
  const dayTotal = entries.reduce((s, e) => s + Number(e.amount), 0);
  return (
    <div className="date-group">
      <div className="date-label">
        {formatDate(date)} · {formatCurrency(dayTotal)}
      </div>
      {entries.map((e) => (
        <EntryCard
          key={e.id}
          entry={e}
          onEdit={() => onEdit(e)}
          onDelete={onDelete}
          deleting={deletingId === e.id}
        />
      ))}
    </div>
  );
}
