import { useState, useCallback } from "react";
import {
  fetchEntries,
  createEntry,
  updateEntry,
  deleteEntry,
} from "../api/mongoApi";

/**
 * Manages all entry state and CRUD operations against the MongoDB backend.
 * addLocal(entry) puts an entry that was already saved elsewhere (the Scan
 * tab) at the top of the list without another round trip.
 */
export function useEntries() {
  const [entries,     setEntries]     = useState([]);
  const [initState,   setInitState]   = useState("idle");   // idle | loading | done | error
  const [initError,   setInitError]   = useState(null);
  const [syncStatus,  setSyncStatus]  = useState("idle");   // idle | loading | connected | error
  const [saving,      setSaving]      = useState(false);
  const [deletingId,  setDeletingId]  = useState(null);

  // ── load (initial connect) ────────────────────────────────────────────────
  const connectAndLoad = useCallback(async (showToast) => {
    setInitState("loading");
    setInitError(null);
    setSyncStatus("loading");
    try {
      const data = await fetchEntries();
      setEntries(data);
      setSyncStatus("connected");
      setInitState("done");
      showToast(`Loaded ${data.length} entries from MongoDB`);
    } catch (err) {
      console.error(err);
      setInitError(
        err.status === 401
          ? "That access key was not accepted. Check it and try again."
          : err.status === 503
            ? "The server is missing its access key setting (APP_ACCESS_KEY). Ask whoever set it up."
            : "Could not connect to the server. Make sure the backend is running on port 5000."
      );
      setSyncStatus("error");
      setInitState("error");
    }
  }, []);

  // ── refresh ────────────────────────────────────────────────────────────────
  const refresh = useCallback(async (showToast) => {
    setSyncStatus("loading");
    try {
      const data = await fetchEntries();
      setEntries(data);
      setSyncStatus("connected");
      showToast("Refreshed from MongoDB");
    } catch (err) {
      console.error(err);
      setSyncStatus("error");
      showToast("Refresh failed");
    }
  }, []);

  // ── save (add or edit) ─────────────────────────────────────────────────────
  const save = useCallback(async (form, editId, showToast, onDone) => {
    setSaving(true);
    setSyncStatus("loading");
    try {
      const payload = {
        category: form.category,
        member:   form.member,
        item:     form.item,
        amount:   Number(form.amount),
        date:     form.date,
        note:     form.note || "",
        // Keep a scanned bill's items when it is edited in the Add form.
        items:    form.items ?? [],
      };

      if (editId !== null) {
        // Update existing
        const updated = await updateEntry(editId, payload);
        setEntries((prev) =>
          prev.map((e) => (e.id === editId ? updated : e))
        );
        showToast("Updated in MongoDB ✓");
      } else {
        // Create new
        const created = await createEntry(payload);
        setEntries((prev) => [created, ...prev]);
        showToast("Saved to MongoDB ✓");
      }

      setSyncStatus("connected");
      onDone();
    } catch (err) {
      console.error(err);
      setSyncStatus("error");
      showToast(`Failed to save: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }, []);

  // ── remove ─────────────────────────────────────────────────────────────────
  const remove = useCallback(async (id, showToast) => {
    setDeletingId(id);
    setSyncStatus("loading");
    try {
      await deleteEntry(id);
      setEntries((prev) => prev.filter((e) => e.id !== id));
      setSyncStatus("connected");
      showToast("Deleted from MongoDB ✓");
    } catch (err) {
      console.error(err);
      setSyncStatus("error");
      showToast(`Delete failed: ${err.message}`);
    } finally {
      setDeletingId(null);
    }
  }, []);

  // ── addLocal (entry already saved by another screen) ─────────────────────
  const addLocal = useCallback((entry) => {
    setEntries((prev) => [entry, ...prev]);
  }, []);

  return {
    entries,
    initState,
    initError,
    syncStatus,
    saving,
    deletingId,
    connectAndLoad,
    refresh,
    save,
    remove,
    addLocal,
  };
}
