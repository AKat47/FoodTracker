import { useState, useRef, useEffect } from "react";
import { createEntry } from "../../api/mongoApi";
import { CATEGORIES, EMOJI_MAP, MEMBERS } from "../../constants";
import { toISODate } from "../../utils";

const PAYERS = MEMBERS.filter((m) => m !== "Everyone");

// Today's date in the user's local timezone (not UTC), so early-morning
// entries in India are not dated yesterday.
const blankScanForm = () => ({
  item: "", category: CATEGORIES[0], member: PAYERS[0],
  amount: "", date: toISODate(new Date()), note: "",
});

/**
 * Attach a photo of the bill and type in its details while looking at it.
 * The photo is only shown for reference: it is not read or uploaded.
 *
 * - onSaved(entry)  called after an entry is created, so the list can refresh
 * - onDone()        called when the user goes back to the log
 * - showToast(msg)  used to report a failed save
 */
export function ScanView({ onSaved, onDone, showToast }) {
  const [phase, setPhase]   = useState("idle");   // idle | review | saved
  const [imgSrc, setImgSrc] = useState(null);
  const [form, setForm]     = useState(blankScanForm);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef();

  // Free the previous photo's object URL when it changes or the tab closes.
  useEffect(() => () => { if (imgSrc) URL.revokeObjectURL(imgSrc); }, [imgSrc]);

  const handleFile = (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    setImgSrc(URL.createObjectURL(file));
    setPhase("review");
  };

  const onDrop = (e) => {
    e.preventDefault();
    handleFile(e.dataTransfer.files[0]);
  };

  const canSave = form.item.trim() && form.amount !== "" && !isNaN(Number(form.amount));

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const created = await createEntry({ ...form, amount: Number(form.amount) });
      setPhase("saved");
      onSaved?.(created);
    } catch (err) {
      console.error(err);
      showToast?.(`Failed to save: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setPhase("idle");
    setImgSrc(null);
    setForm(blankScanForm());
  };

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  /* ────────── IDLE ────────── */
  if (phase === "idle") return (
    <div className="scan-root">
      <div className="scan-hero">
        <p className="scan-kicker">New entry</p>
        <h2 className="scan-headline">Snap the bill.<br/>
          <span className="scan-headline-accent">Then type it in.</span>
        </h2>
      </div>

      <div
        className="scan-dropzone"
        onClick={() => fileRef.current.click()}
        onDrop={onDrop}
        onDragOver={(e) => e.preventDefault()}
      >
        <div className="scan-corners">
          <span className="sc tl"/><span className="sc tr"/>
          <span className="sc bl"/><span className="sc br"/>
        </div>
        <div className="scan-drop-inner">
          <div className="scan-drop-icon">📄</div>
          <p className="scan-drop-title">Tap to add a receipt photo</p>
          <p className="scan-drop-sub">or drag &amp; drop an image</p>
          <button className="scan-upload-btn" onClick={(e) => { e.stopPropagation(); fileRef.current.click(); }}>
            Choose photo…
          </button>
        </div>
      </div>

      <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }}
        data-testid="scan-file" onChange={(e) => handleFile(e.target.files[0])} />

      <p className="scan-tip">
        The photo stays on your device and is only shown while you fill in the details.
        No photo? Use ＋ Add Entry instead.
      </p>
    </div>
  );

  /* ────────── REVIEW ────────── */
  if (phase === "review") return (
    <div className="scan-root">
      <div className="scan-hero">
        <p className="scan-kicker">Step 2 · Fill in the details</p>
        <h2 className="scan-headline">Copy from the bill,<br/>
          <span className="scan-headline-accent">then save.</span>
        </h2>
      </div>

      <div className="scan-review-grid">
        <div className="scan-thumb-wrap">
          <img src={imgSrc} alt="Receipt photo" className="scan-thumb" />
          <button className="scan-retake" onClick={reset}>↩ Retake</button>
        </div>

        <div className="scan-form-panel">
          <div className="scan-field">
            <label className="scan-label" htmlFor="scan-item">WHAT WAS IT?</label>
            <input id="scan-item" className="scan-input" placeholder="e.g. Dinner at Mahesh Lunch Home"
              value={form.item} onChange={set("item")} />
          </div>

          <div className="scan-field">
            <label className="scan-label" htmlFor="scan-amount">AMOUNT (₹)</label>
            <input id="scan-amount" className="scan-input big" type="number" placeholder="0.00" min="0" step="0.01"
              value={form.amount} onChange={set("amount")} />
          </div>

          <div className="scan-field">
            <span className="scan-label">CATEGORY</span>
            <div className="scan-seg">
              {CATEGORIES.map((c) => (
                <button key={c}
                  className={`scan-seg-btn${form.category === c ? " active cat-" + c.split(" ")[0].toLowerCase() : ""}`}
                  aria-pressed={form.category === c}
                  onClick={() => setForm((f) => ({ ...f, category: c }))}>
                  {EMOJI_MAP[c]} {c}
                </button>
              ))}
            </div>
          </div>

          <div className="scan-field">
            <span className="scan-label">WHO PAID?</span>
            <div className="scan-members">
              {PAYERS.map((m) => (
                <button key={m}
                  className={`scan-member-btn${form.member === m ? " active" : ""}`}
                  aria-pressed={form.member === m}
                  onClick={() => setForm((f) => ({ ...f, member: m }))}>
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="scan-field-row">
            <div className="scan-field">
              <label className="scan-label" htmlFor="scan-date">DATE</label>
              <input id="scan-date" className="scan-input" type="date"
                value={form.date} onChange={set("date")} />
            </div>
            <div className="scan-field">
              <label className="scan-label" htmlFor="scan-note">NOTE</label>
              <input id="scan-note" className="scan-input" placeholder="Optional"
                value={form.note} onChange={set("note")} />
            </div>
          </div>

          <div className="scan-actions">
            <button
              className={`scan-save-btn${canSave ? "" : " disabled"}`}
              onClick={handleSave}
              disabled={saving || !canSave}>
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
          <button className="scan-save-btn" onClick={reset}>Add another</button>
          <button className="scan-discard-btn" onClick={onDone}>Back to log</button>
        </div>
      </div>
    </div>
  );
}
