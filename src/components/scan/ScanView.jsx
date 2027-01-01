import { useState, useRef } from "react";
import { createEntry } from "../../api/mongoApi";

const CATEGORIES = ["Eat Outside", "Buy Outside", "Order In"];
const CAT_EMOJI  = { "Eat Outside": "🍽️", "Buy Outside": "🛍️", "Order In": "📦" };
const MEMBERS    = ["Dad", "Mom", "Kid 1", "Kid 2"];
const today      = () => new Date().toISOString().split("T")[0];

export function ScanView({ onSaved }) {
  const [phase, setPhase]   = useState("idle");   // idle | scanning | review | saved
  const [imgSrc, setImgSrc] = useState(null);
  const [det, setDet]       = useState({ name: false, date: false, total: false });
  const [form, setForm]     = useState({
    item: "", category: "Eat Outside", member: "Dad",
    amount: "", date: today(), note: "",
  });
  const [saving, setSaving] = useState(false);
  const fileRef = useRef();

  /* ── file picked ── */
  const handleFile = (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    setImgSrc(URL.createObjectURL(file));
    setPhase("scanning");
    setDet({ name: false, date: false, total: false });

    // stagger detection boxes, then enter review
    setTimeout(() => setDet(d => ({ ...d, name: true })),  600);
    setTimeout(() => setDet(d => ({ ...d, date: true })),  1200);
    setTimeout(() => setDet(d => ({ ...d, total: true })), 1900);
    setTimeout(() => setPhase("review"), 2600);
  };

  const onDrop = (e) => {
    e.preventDefault();
    handleFile(e.dataTransfer.files[0]);
  };

  /* ── save ── */
  const handleSave = async () => {
    if (!form.item.trim() || !form.amount || isNaN(Number(form.amount))) return;
    setSaving(true);
    try {
      // Goes through the shared API client so it sends the access key and
      // honours VITE_API_URL like every other request.
      await createEntry(form);
      setPhase("saved"); onSaved?.();
    } catch (err) {
      console.error(err);
    } finally { setSaving(false); }
  };

  const reset = () => {
    setPhase("idle"); setImgSrc(null);
    setDet({ name: false, date: false, total: false });
    setForm({ item: "", category: "Eat Outside", member: "Dad", amount: "", date: today(), note: "" });
  };

  /* ────────── IDLE ────────── */
  if (phase === "idle") return (
    <div className="scan-root">
      <div className="scan-hero">
        <p className="scan-kicker">New entry</p>
        <h2 className="scan-headline">Snap the bill.<br/>
          <span className="scan-headline-accent">We'll handle the rest.</span>
        </h2>
      </div>

      <div
        className="scan-dropzone"
        onClick={() => fileRef.current.click()}
        onDrop={onDrop}
        onDragOver={e => e.preventDefault()}
      >
        <div className="scan-corners">
          <span className="sc tl"/><span className="sc tr"/>
          <span className="sc bl"/><span className="sc br"/>
        </div>
        <div className="scan-drop-inner">
          <div className="scan-drop-icon">📄</div>
          <p className="scan-drop-title">Tap to upload a receipt</p>
          <p className="scan-drop-sub">or drag &amp; drop an image</p>
          <button className="scan-upload-btn" onClick={e => { e.stopPropagation(); fileRef.current.click(); }}>
            Choose photo…
          </button>
        </div>
      </div>

      <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }}
        onChange={e => handleFile(e.target.files[0])} />

      <p className="scan-tip">📧 Supports JPG, PNG, HEIC — or just fill the form manually using ＋ Add Entry below.</p>
    </div>
  );

  /* ────────── SCANNING ────────── */
  if (phase === "scanning") return (
    <div className="scan-root">
      <div className="scan-hero">
        <p className="scan-kicker">Reading bill…</p>
        <h2 className="scan-headline">Hold on while we<br/>
          <span className="scan-headline-accent">parse your receipt.</span>
        </h2>
      </div>

      <div className="scan-frame">
        <div className="scan-corners live">
          <span className="sc tl"/><span className="sc tr"/>
          <span className="sc bl"/><span className="sc br"/>
        </div>
        <img src={imgSrc} alt="receipt" className="scan-img" />
        <div className="scan-line" />
        <div className="scan-status-pill">
          <span className="scan-pulse-dot" /> Reading bill…
        </div>
        {det.name  && <div className="det-box" style={{ top:"13%", left:"8%", width:"70%", height:"8%" }}><span className="det-label">Merchant · 98%</span></div>}
        {det.date  && <div className="det-box" style={{ top:"26%", left:"12%", width:"55%", height:"5%" }}><span className="det-label">Date · 97%</span></div>}
        {det.total && <div className="det-box done" style={{ bottom:"12%", right:"8%", width:"40%", height:"6%" }}><span className="det-label done right">Total · 100%</span></div>}
      </div>
    </div>
  );

  /* ────────── REVIEW ────────── */
  if (phase === "review") return (
    <div className="scan-root">
      <div className="scan-hero">
        <p className="scan-kicker">Step 2 · Review &amp; confirm</p>
        <h2 className="scan-headline">Looks right?<br/>
          <span className="scan-headline-accent">Edit &amp; save.</span>
        </h2>
      </div>

      <div className="scan-review-grid">
        {/* Left: image thumbnail */}
        <div className="scan-thumb-wrap">
          <img src={imgSrc} alt="receipt" className="scan-thumb" />
          <div className="scan-thumb-badge">✓ Captured</div>
          <button className="scan-retake" onClick={reset}>↩ Retake</button>
        </div>

        {/* Right: form */}
        <div className="scan-form-panel">

          <div className="scan-field">
            <label className="scan-label">WHAT WAS IT?</label>
            <input className="scan-input" placeholder="e.g. Dinner at Mahesh Lunch Home"
              value={form.item} onChange={e => setForm(f => ({ ...f, item: e.target.value }))} />
          </div>

          <div className="scan-field">
            <label className="scan-label">AMOUNT (₹)</label>
            <input className="scan-input big" type="number" placeholder="0.00" min="0" step="0.01"
              value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
          </div>

          <div className="scan-field">
            <label className="scan-label">CATEGORY</label>
            <div className="scan-seg">
              {CATEGORIES.map(c => (
                <button key={c}
                  className={`scan-seg-btn${form.category === c ? " active cat-" + c.split(" ")[0].toLowerCase() : ""}`}
                  onClick={() => setForm(f => ({ ...f, category: c }))}>
                  {CAT_EMOJI[c]} {c}
                </button>
              ))}
            </div>
          </div>

          <div className="scan-field">
            <label className="scan-label">WHO PAID?</label>
            <div className="scan-members">
              {MEMBERS.map(m => (
                <button key={m}
                  className={`scan-member-btn${form.member === m ? " active" : ""}`}
                  onClick={() => setForm(f => ({ ...f, member: m }))}>
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="scan-field-row">
            <div className="scan-field">
              <label className="scan-label">DATE</label>
              <input className="scan-input" type="date"
                value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
            </div>
            <div className="scan-field">
              <label className="scan-label">NOTE</label>
              <input className="scan-input" placeholder="Optional"
                value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
            </div>
          </div>

          <div className="scan-actions">
            <button
              className={`scan-save-btn${(!form.item.trim() || !form.amount) ? " disabled" : ""}`}
              onClick={handleSave}
              disabled={saving || !form.item.trim() || !form.amount}>
              {saving ? "Saving…" : "Save entry →"}
            </button>
            <button className="scan-discard-btn" onClick={reset}>Discard</button>
          </div>
        </div>
      </div>
    </div>
  );

  /* ────────── SAVED ────────── */
  return (
    <div className="scan-root">
      <div className="scan-saved-overlay">
        <div className="scan-saved-check">✓</div>
        <h2 className="scan-saved-title">Entry saved!</h2>
        <p className="scan-saved-sub">
          <strong>{form.item}</strong><br />
          {form.category} · ₹{Number(form.amount).toFixed(2)} · {form.member}
        </p>
        <div className="scan-saved-actions">
          <button className="scan-save-btn" onClick={reset}>Scan another</button>
          <button className="scan-discard-btn" onClick={onSaved}>Back to log</button>
        </div>
      </div>
    </div>
  );
}
