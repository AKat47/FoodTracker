const TABS = [
  { id: "home",     label: "📋 Log"      },
  { id: "calendar", label: "📅 Calendar" },
  { id: "stats",    label: "📊 Stats"    },
  { id: "scan",     label: "📷 Scan"     },
];

export function TabBar({ view, onChange }) {
  return (
    <div className="tab-bar">
      {TABS.map((t) => (
        <button
          key={t.id}
          className={`tab${view === t.id ? " active" : ""}`}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
