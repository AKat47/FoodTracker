import { useState }       from "react";
import { FilterBar }      from "../filters/FilterBar";
import { SummaryStrip }   from "../filters/SummaryStrip";
import { EntryList }      from "../entries/EntryList";

export function HomeView({ entries, onEdit, onDelete, deletingId }) {
  const [filterCat,    setFilterCat]    = useState("All");
  const [filterMember, setFilterMember] = useState("Everyone");

  const filtered = entries
    .filter((e) =>
      (filterCat    === "All"      || e.category === filterCat) &&
      (filterMember === "Everyone" || e.member   === filterMember)
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  const filteredTotal = filtered.reduce((s, e) => s + Number(e.amount), 0);

  return (
    <div className="content">
      <FilterBar
        filterCat={filterCat}
        filterMember={filterMember}
        onCatChange={setFilterCat}
        onMemberChange={setFilterMember}
      />
      <SummaryStrip count={filtered.length} total={filteredTotal} />
      <EntryList
        entries={filtered}
        onEdit={onEdit}
        onDelete={onDelete}
        deletingId={deletingId}
      />
    </div>
  );
}
