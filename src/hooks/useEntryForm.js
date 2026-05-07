import { useState, useCallback } from "react";
import { BLANK_FORM } from "../constants";

/** Manages add/edit form state */
export function useEntryForm() {
  const [form,   setForm]   = useState(BLANK_FORM);
  const [editId, setEditId] = useState(null);

  /** Populate the form with an existing entry for editing */
  const startEdit = useCallback((entry) => {
    setForm({ ...entry, amount: String(entry.amount) });
    setEditId(entry.id);
  }, []);

  /** Reset the form to defaults */
  const reset = useCallback(() => {
    setForm(BLANK_FORM);
    setEditId(null);
  }, []);

  return { form, setForm, editId, startEdit, reset };
}
