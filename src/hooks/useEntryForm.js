import { useState, useCallback } from "react";
import { blankForm } from "../constants";

/** Manages add/edit form state */
export function useEntryForm() {
  const [form,   setForm]   = useState(blankForm);
  const [editId, setEditId] = useState(null);

  /** Populate the form with an existing entry for editing */
  const startEdit = useCallback((entry) => {
    setForm({ ...entry, amount: String(entry.amount) });
    setEditId(entry.id);
  }, []);

  /** Reset the form to defaults */
  const reset = useCallback(() => {
    setForm(blankForm());
    setEditId(null);
  }, []);

  return { form, setForm, editId, startEdit, reset };
}
