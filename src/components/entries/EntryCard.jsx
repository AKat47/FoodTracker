import { EMOJI_MAP }        from "../../constants";
import { formatCurrency }    from "../../utils";
import { EntryBadges }       from "./EntryBadges";
import { EntryActions }      from "./EntryActions";

// Map category to CSS-class suffix for coloured icon box
const CAT_BG = {
  "Eat Outside": "#FF6B47",
  "Buy Outside": "#3D7CC9",
  "Order In":    "#5B8E5A",
};

export function EntryCard({ entry, onEdit, onDelete, deleting }) {
  const iconBg = CAT_BG[entry.category] ?? "#FFB800";
  return (
    <div
      className="entry-card"
      style={{ opacity: deleting ? 0.4 : 1 }}
    >
      <div className="entry-icon" style={{ background: iconBg }}>
        {EMOJI_MAP[entry.category]}
      </div>
      <div className="entry-body">
        <div className="entry-top">
          <div className="entry-name">{entry.item}</div>
          <div className="entry-amount">{formatCurrency(entry.amount)}</div>
        </div>
        <EntryBadges category={entry.category} member={entry.member} />
        {entry.items?.length > 0 && (
          <ul className="entry-items" aria-label="Items on this bill">
            {entry.items.map((it, i) => (
              <li key={i}>
                <span>{it.quantity > 1 && <span className="qty">{it.quantity}×</span>}{it.name}</span>
                {it.amount > 0 && <span>{formatCurrency(it.amount)}</span>}
              </li>
            ))}
          </ul>
        )}
        {entry.note && <div className="entry-note">"{entry.note}"</div>}
        <EntryActions
          onEdit={onEdit}
          onDelete={() => onDelete(entry.id)}
          deleting={deleting}
        />
      </div>
    </div>
  );
}
