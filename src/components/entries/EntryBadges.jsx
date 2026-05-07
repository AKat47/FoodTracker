const CAT_COLORS = {
  "Eat Outside": { bg: "#FFE8E3", color: "#FF6B47" },
  "Buy Outside": { bg: "#E0EEFF", color: "#3D7CC9" },
  "Order In":    { bg: "#E2F0E2", color: "#5B8E5A" },
};

export function EntryBadges({ category, member }) {
  const col = CAT_COLORS[category] ?? { bg: "#F4EFE6", color: "#6B645C" };
  return (
    <div className="entry-meta">
      <span className="entry-badge" style={{ background: col.bg, color: col.color }}>
        {category}
      </span>
      <span className="entry-badge" style={{ background: "#F4EFE6", color: "#6B645C" }}>
        👤 {member}
      </span>
    </div>
  );
}
