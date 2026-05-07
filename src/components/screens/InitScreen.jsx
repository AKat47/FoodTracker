import { Spinner } from "../primitives/Spinner";

export function InitScreen({ onConnect, loading, error }) {
  return (
    <div className="init-screen">
      <div className="init-icon">🥘</div>
      <div className="init-title">Ready to track?</div>
      <div className="init-sub">
        Connect to MongoDB to load your family's food data and start logging meals together.
      </div>
      {error && <div className="error-box">{error}</div>}
      <button className="init-btn" onClick={onConnect} disabled={loading}>
        {loading ? <><Spinner /> Connecting…</> : "🔗 Connect & Load"}
      </button>
    </div>
  );
}
