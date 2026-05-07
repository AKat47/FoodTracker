import { CATEGORIES, MEMBERS, EMOJI_MAP } from "../../constants";
import { Spinner }          from "../primitives/Spinner";
import { SegmentedControl } from "./SegmentedControl";
import { FormField }        from "./FormField";

export function AddForm({ form, setForm, editId, onSave, onCancel, saving }) {
  const set  = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const pick = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  return (
    <div className="add-form">
      <div className="form-title">
        {editId ? "Edit entry ✏️" : "Add an entry 🍜"}
      </div>

      <SegmentedControl
        label="Category"
        options={CATEGORIES}
        value={form.category}
        onChange={(v) => pick("category", v)}
        renderLabel={(c) => `${EMOJI_MAP[c]} ${c}`}
      />

      <SegmentedControl
        label="Family Member"
        options={MEMBERS.filter((m) => m !== "Everyone")}
        value={form.member}
        onChange={(v) => pick("member", v)}
      />

      <FormField label="What was it?">
        <input
          className="form-input"
          placeholder="e.g. Ramen at Ichiban"
          value={form.item}
          onChange={set("item")}
        />
      </FormField>

      <div className="form-row">
        <FormField label="Amount ($)">
          <input
            className="form-input"
            type="number"
            placeholder="0.00"
            min="0"
            step="0.01"
            value={form.amount}
            onChange={set("amount")}
          />
        </FormField>
        <FormField label="Date">
          <input
            className="form-input"
            type="date"
            value={form.date}
            onChange={set("date")}
          />
        </FormField>
      </div>

      <FormField label="Note (optional)">
        <input
          className="form-input"
          placeholder="Any note..."
          value={form.note}
          onChange={set("note")}
        />
      </FormField>

      <button className="save-btn" onClick={onSave} disabled={saving}>
        {saving ? (
          <><Spinner /> Saving…</>
        ) : (
          editId ? "Save Changes →" : "Add Entry →"
        )}
      </button>
      <button className="cancel-btn" onClick={onCancel} disabled={saving}>
        Cancel
      </button>
    </div>
  );
}
