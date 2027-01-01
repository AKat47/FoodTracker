import { useState } from "react";
import { Spinner } from "../primitives/Spinner";
import { getAccessKey, setAccessKey } from "../../api/accessKey";

export function InitScreen({ onConnect, loading, error }) {
  const [accessKey, setKey] = useState(getAccessKey);

  const connect = (e) => {
    e.preventDefault();
    setAccessKey(accessKey);
    onConnect();
  };

  return (
    <form className="init-screen" onSubmit={connect}>
      <div className="init-icon">🥘</div>
      <div className="init-title">Ready to track?</div>
      <div className="init-sub">
        Connect to MongoDB to load your family's food data and start logging meals together.
      </div>
      <div className="form-group" style={{ width: "100%", maxWidth: 300 }}>
        <label className="form-label" htmlFor="access-key">Family access key</label>
        <input
          id="access-key"
          className="form-input"
          type="password"
          autoComplete="current-password"
          placeholder="Enter the shared key"
          value={accessKey}
          onChange={(e) => setKey(e.target.value)}
        />
      </div>
      {error && <div className="error-box">{error}</div>}
      <button type="submit" className="init-btn" disabled={loading}>
        {loading ? <><Spinner /> Connecting…</> : "🔗 Connect & Load"}
      </button>
    </form>
  );
}
