import { useState, useCallback } from "react";
import { SHEET_NAME } from "../constants";
import {
  sheetsLoad,
  sheetsCreate,
  sheetsAppendRow,
  sheetsUpdateAllRows,
  rowToEntry,
} from "../api/sheetsApi";

/**
 * Encapsulates all Google Sheets state and operations.
 * Returns entries, status flags, and async action handlers.
 */
export function useSheets() {
  const [entries,        setEntries]        = useState([]);
  const [spreadsheetId,  setSpreadsheetId]  = useState(null);
  const [initState,      setInitState]      = useState("idle");    // idle | loading | done | error
  const [initError,      setInitError]      = useState(null);
  const [syncStatus,     setSyncStatus]     = useState("idle");    // idle | loading | connected | error
  const [saving,         setSaving]         = useState(false);
  const [deletingId,     setDeletingId]     = useState(null);

  /** Parse rows from a sheetsLoad result, skipping the header */
  const parseRows = (result) =>
    (result.rows || []).slice(1).map(rowToEntry).filter(Boolean);

  // ── connectAndLoad ──────────────────────────────────────────────────────────
  /** Find or create the sheet and load all rows */
  const connectAndLoad = useCallback(async (showToast) => {
    setInitState("loading");
    setInitError(null);
    setSyncStatus("loading");
    try {
      const result = await sheetsLoad();
      if (result.found) {
        const parsed = parseRows(result);
        setEntries(parsed);
        setSpreadsheetId(result.spreadsheetId);
        showToast(`Loaded ${parsed.length} entries from Google Sheets`);
      } else {
        const created = await sheetsCreate();
        setSpreadsheetId(created.spreadsheetId);
        setEntries([]);
        showToast("Created new sheet: " + SHEET_NAME);
      }
      setSyncStatus("connected");
      setInitState("done");
    } catch (err) {
      console.error(err);
      setInitError(
        "Could not connect to Google Sheets. Make sure Google Drive is connected and try again."
      );
      setSyncStatus("error");
      setInitState("error");
    }
  }, []);

  // ── refresh ─────────────────────────────────────────────────────────────────
  /** Re-pull all rows from the sheet */
  const refresh = useCallback(async (showToast) => {
    if (!spreadsheetId) return;
    setSyncStatus("loading");
    try {
      const result = await sheetsLoad();
      if (result.found) {
        setEntries(parseRows(result));
        showToast("Refreshed from Google Sheets");
      }
      setSyncStatus("connected");
    } catch {
      setSyncStatus("error");
      showToast("Refresh failed");
    }
  }, [spreadsheetId]);

  // ── save ────────────────────────────────────────────────────────────────────
  /** Add a new entry or update an existing one */
  const save = useCallback(async (form, editId, showToast, onDone) => {
    setSaving(true);
    setSyncStatus("loading");
    try {
      if (editId !== null) {
        const updated = entries.map((e) =>
          e.id === editId ? { ...form, id: editId, amount: Number(form.amount) } : e
        );
        await sheetsUpdateAllRows(spreadsheetId, updated);
        setEntries(updated);
        showToast("Updated in Google Sheets ✓");
      } else {
        const newEntry = { ...form, id: String(Date.now()), amount: Number(form.amount) };
        await sheetsAppendRow(spreadsheetId, newEntry);
        setEntries((prev) => [newEntry, ...prev]);
        showToast("Saved to Google Sheets ✓");
      }
      setSyncStatus("connected");
      onDone();
    } catch (err) {
      console.error(err);
      setSyncStatus("error");
      showToast("Failed to save — check connection");
    } finally {
      setSaving(false);
    }
  }, [entries, spreadsheetId]);

  // ── remove ──────────────────────────────────────────────────────────────────
  /** Delete an entry by id */
  const remove = useCallback(async (id, showToast) => {
    setDeletingId(id);
    setSyncStatus("loading");
    try {
      const updated = entries.filter((e) => e.id !== id);
      await sheetsUpdateAllRows(spreadsheetId, updated);
      setEntries(updated);
      setSyncStatus("connected");
      showToast("Deleted from Google Sheets ✓");
    } catch {
      setSyncStatus("error");
      showToast("Delete failed");
    } finally {
      setDeletingId(null);
    }
  }, [entries, spreadsheetId]);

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
  };
}
