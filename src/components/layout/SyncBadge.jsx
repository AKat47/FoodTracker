import { Spinner } from "../primitives/Spinner";

const SYNC_CFG = {
  connected: { cls: "sync-ok",      icon: "✓", label: "Synced with MongoDB" },
  loading:   { cls: "sync-loading", icon: null, label: "Syncing…" },
  error:     { cls: "sync-err",     icon: "✕", label: "Sync error" },
  idle:      { cls: "sync-loading", icon: "○", label: "Not connected" },
};

export function SyncBadge({ status, onRefresh }) {
  const cfg = SYNC_CFG[status] ?? SYNC_CFG.idle;
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <span className={`sync-badge ${cfg.cls}`}>
        {status === "loading" ? <Spinner /> : cfg.icon} {cfg.label}
      </span>
      {status !== "loading" && (
        <button className="refresh-btn" onClick={onRefresh} title="Reload from sheet">
          ⟳
        </button>
      )}
    </div>
  );
}
