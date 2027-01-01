import { useState, useRef, useEffect } from "react";
import { createEntry, scanReceipt } from "../../api/mongoApi";
import { CATEGORIES, EMOJI_MAP, MEMBERS } from "../../constants";
import { toISODate, formatCurrency } from "../../utils";
import { shrinkPhoto } from "../../utils/image";
import { Spinner } from "../primitives/Spinner";

const PAYERS = MEMBERS.filter((m) => m !== "Everyone");

// Today's date in the user's local timezone (not UTC), so early-morning
// entries in India are not dated yesterday.
const blankScanForm = () => ({
  item: "", category: CATEGORIES[0], member: PAYERS[0],
  amount: "", date: toISODate(new Date()), note: "", items: [],
});

// Item rows are edited as strings and turned back into numbers on save.
const toRow  = (i) => ({ name: i.name, quantity: String(i.quantity ?? 1), amount: i.amount ? String(i.amount) : "" });
const toItem = (r) => ({ name: r.name.trim(), quantity: Number(r.quantity) || 1, amount: Number(r.amount) || 0 });

/**
 * Snap a bill: the photo is sent to the server, which asks Claude to read the
 * shop, date, total and items. The form is filled in from that for the user
 * to check and save as one entry, with each item kept as its own line under
 * the bill. If reading fails,
 * the same form is left blank to fill in by hand. The photo is not stored.
 *
 * - onSaved(entry)  called after an entry is created, so the list can refresh
 * - onDone()        called when the user goes back to the log
 * - showToast(msg)  used to report a failed save
 */
export function ScanView({ onSaved, onDone, showToast }) {
  const [phase, setPhase]   = useState("idle");   // idle | reading | review | saved
  const [imgSrc, setImgSrc] = useState(null);
  const [form, setForm]     = useState(blankScanForm);
  const [saving, setSaving] = useState(false);
  const [readResult, setReadResult] = useState(null); // null | "filled" | message why not
  const fileRef = useRef();
  const scanId  = useRef(0); // ignore a scan that finishes after Retake

  // Free the previous photo's object URL when it changes or the tab closes.
  useEffect(() => () => { if (imgSrc) URL.revokeObjectURL(imgSrc); }, [imgSrc]);

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    const id = ++scanId.current;
    setImgSrc(URL.createObjectURL(file));
    setReadResult(null);
    setPhase("reading");

    try {
      const scan = await scanReceipt(await shrinkPhoto(file));
      if (id !== scanId.current) return;
      setForm((f) => ({
        ...f,
        item:     scan.merchant || f.item,
        amount:   scan.total != null ? String(scan.total) : f.amount,
        date:     scan.date || f.date,
        category: CATEGORIES.includes(scan.category) ? scan.category : f.category,
        items:    (scan.items ?? []).map(toRow),
      }));
      setReadResult("filled");
    } catch (err) {
      if (id !== scanId.current) return;
      console.error(err);
      setReadResult(err.message || "Couldn't read the bill.");
    }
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
      const created = await createEntry({
        ...form,
        amount: Number(form.amount),
        items:  form.items.filter((r) => r.name.trim()).map(toItem),
      });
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
    scanId.current++;
    setReadResult(null);
    setPhase("idle");
    setImgSrc(null);
    setForm(blankScanForm());
  };

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const setRow = (i, key) => (e) => setForm((f) => ({
    ...f, items: f.items.map((r, j) => (j === i ? { ...r, [key]: e.target.value } : r)),
  }));
  const addRow    = () => setForm((f) => ({ ...f, items: [...f.items, { name: "", quantity: "1", amount: "" }] }));
  const removeRow = (i) => setForm((f) => ({ ...f, items: f.items.filter((_, j) => j !== i) }));

  const itemsSum = form.items.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const total    = Number(form.amount) || 0;

  /* ────────── IDLE ────────── */
  if (phase === "idle") return (
    <div className="scan-root">
      <div className="scan-hero">
        <p className="scan-kicker">New entry</p>
        <h2 className="scan-headline">Snap the bill.<br/>
          <span className="scan-headline-accent">We'll read it for you.</span>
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
          <p className="scan-drop-title">Tap to scan a bill</p>
          <p className="scan-drop-sub">or drag &amp; drop an image</p>
          <button className="scan-upload-btn" onClick={(e) => { e.stopPropagation(); fileRef.current.click(); }}>
            Choose photo…
          </button>
        </div>
      </div>

      <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }}
        data-testid="scan-file" onChange={(e) => handleFile(e.target.files[0])} />

      <p className="scan-tip">
        The shop, date, total and items are read from the photo for you to check.
        The photo is not saved. No bill? Use ＋ Add Entry instead.
      </p>
    </div>
  );

  /* ────────── READING ────────── */
  if (phase === "reading") return (
    <div className="scan-root">
      <div className="scan-hero">
        <p className="scan-kicker">Reading bill…</p>
        <h2 className="scan-headline">Hold on while we<br/>
          <span className="scan-headline-accent">read your bill.</span>
        </h2>
      </div>
      <div className="scan-thumb-wrap">
        <img src={imgSrc} alt="Receipt photo" className="scan-thumb" />
      </div>
      <div className="scan-reading" role="status">
        <Spinner /> Reading the shop, date, total and items…
      </div>
      <button className="scan-discard-btn" onClick={reset}>Cancel</button>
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

      {readResult === "filled" ? (
        <div className="scan-banner ok" role="status">
          Filled in from the bill. Check it against the photo before saving.
        </div>
      ) : readResult ? (
        <div className="scan-banner warn" role="alert">
          {readResult} Fill in the details by hand.
        </div>
      ) : null}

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

          <div className="scan-field">
            <span className="scan-label">ITEMS ON THE BILL</span>
            {form.items.length === 0 && <p className="scan-items-empty">No items listed.</p>}
            {form.items.map((r, i) => (
              <div className="scan-item-row" key={i}>
                <input className="scan-input" aria-label={`Item ${i + 1} name`} placeholder="Item"
                  value={r.name} onChange={setRow(i, "name")} />
                <input className="scan-input qty" aria-label={`Item ${i + 1} quantity`} type="number" min="0" step="1"
                  value={r.quantity} onChange={setRow(i, "quantity")} />
                <input className="scan-input price" aria-label={`Item ${i + 1} price`} type="number" min="0" step="0.01" placeholder="₹"
                  value={r.amount} onChange={setRow(i, "amount")} />
                <button className="scan-item-remove" aria-label={`Remove item ${i + 1}`} onClick={() => removeRow(i)}>✕</button>
              </div>
            ))}
            <button className="scan-item-add" onClick={addRow}>＋ Add item</button>
            {form.items.length > 0 && total > 0 && Math.abs(itemsSum - total) >= 0.01 && (
              <p className="scan-items-diff">
                Items add up to {formatCurrency(itemsSum)}; the bill total is {formatCurrency(total)} (tax,
                charges or discounts). The total is what gets counted.
              </p>
            )}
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
          {form.items.some((r) => r.name.trim()) && (
            <><br />{form.items.filter((r) => r.name.trim()).length} items</>
          )}
        </p>
        <div className="scan-saved-actions">
          <button className="scan-save-btn" onClick={reset}>Add another</button>
          <button className="scan-discard-btn" onClick={onDone}>Back to log</button>
        </div>
      </div>
    </div>
  );
}
