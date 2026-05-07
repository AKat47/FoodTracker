import { groupByDate }  from "../../utils";
import { EmptyState }   from "../primitives/EmptyState";
import { DateGroup }    from "./DateGroup";

export function EntryList({ entries, onEdit, onDelete, deletingId }) {
  if (entries.length === 0) return <EmptyState />;

  return Object.entries(groupByDate(entries)).map(([date, dayEntries]) => (
    <DateGroup
      key={date}
      date={date}
      entries={dayEntries}
      onEdit={onEdit}
      onDelete={onDelete}
      deletingId={deletingId}
    />
  ));
}
