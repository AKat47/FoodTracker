import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("../../src/api/mongoApi", () => ({
  fetchEntries: vi.fn(),
  createEntry:  vi.fn(),
  updateEntry:  vi.fn(),
  deleteEntry:  vi.fn(),
}));

import * as api from "../../src/api/mongoApi";
import { useEntries }   from "../../src/hooks/useEntries";
import { useEntryForm } from "../../src/hooks/useEntryForm";
import { useToast }     from "../../src/hooks/useToast";
import { BLANK_FORM }   from "../../src/constants";

const e1 = { id: "1", category: "Eat Outside", member: "Dad", item: "Dosa", amount: 50, date: "2024-01-01", note: "" };
const e2 = { id: "2", category: "Order In",    member: "Mom", item: "Pizza", amount: 300, date: "2024-01-02", note: "" };

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("useEntries", () => {
  it("connectAndLoad loads entries and reports success", async () => {
    api.fetchEntries.mockResolvedValue([e1, e2]);
    const toast = vi.fn();
    const { result } = renderHook(() => useEntries());
    await act(() => result.current.connectAndLoad(toast));
    expect(result.current.entries).toEqual([e1, e2]);
    expect(result.current.initState).toBe("done");
    expect(result.current.syncStatus).toBe("connected");
    expect(toast).toHaveBeenCalledWith("Loaded 2 entries from MongoDB");
  });

  it("connectAndLoad surfaces an error state when the server is down", async () => {
    api.fetchEntries.mockRejectedValue(new Error("network"));
    const { result } = renderHook(() => useEntries());
    await act(() => result.current.connectAndLoad(vi.fn()));
    expect(result.current.initState).toBe("error");
    expect(result.current.syncStatus).toBe("error");
    expect(result.current.initError).toMatch(/Could not connect/);
  });

  it("connectAndLoad explains a rejected access key", async () => {
    api.fetchEntries.mockRejectedValue(Object.assign(new Error("Access key missing or incorrect"), { status: 401 }));
    const { result } = renderHook(() => useEntries());
    await act(() => result.current.connectAndLoad(vi.fn()));
    expect(result.current.initState).toBe("error");
    expect(result.current.initError).toMatch(/access key was not accepted/);
  });

  it("refresh replaces entries, and toasts on failure", async () => {
    api.fetchEntries.mockResolvedValueOnce([e1]).mockRejectedValueOnce(new Error("x"));
    const toast = vi.fn();
    const { result } = renderHook(() => useEntries());
    await act(() => result.current.refresh(toast));
    expect(result.current.entries).toEqual([e1]);
    await act(() => result.current.refresh(toast));
    expect(toast).toHaveBeenLastCalledWith("Refresh failed");
    expect(result.current.syncStatus).toBe("error");
    expect(result.current.entries).toEqual([e1]);
  });

  it("save creates a new entry with a normalised payload and prepends it", async () => {
    api.fetchEntries.mockResolvedValue([e1]);
    api.createEntry.mockResolvedValue(e2);
    const onDone = vi.fn();
    const { result } = renderHook(() => useEntries());
    await act(() => result.current.connectAndLoad(vi.fn()));
    await act(() =>
      result.current.save({ ...e2, id: undefined, amount: "300", note: undefined, extra: 1 }, null, vi.fn(), onDone)
    );
    expect(api.createEntry).toHaveBeenCalledWith({
      category: "Order In", member: "Mom", item: "Pizza", amount: 300, date: "2024-01-02", note: "", items: [],
    });
    expect(result.current.entries).toEqual([e2, e1]);
    expect(result.current.saving).toBe(false);
    expect(onDone).toHaveBeenCalled();
  });

  it("save with an editId updates the matching entry in place", async () => {
    api.fetchEntries.mockResolvedValue([e1, e2]);
    const updated = { ...e1, item: "Masala Dosa" };
    api.updateEntry.mockResolvedValue(updated);
    const { result } = renderHook(() => useEntries());
    await act(() => result.current.connectAndLoad(vi.fn()));
    await act(() => result.current.save({ ...updated }, "1", vi.fn(), vi.fn()));
    expect(api.updateEntry).toHaveBeenCalledWith("1", expect.objectContaining({ item: "Masala Dosa" }));
    expect(result.current.entries).toEqual([updated, e2]);
  });

  it("save keeps a bill's items when it is edited", async () => {
    const items = [{ name: "Dosa", quantity: 2, amount: 160 }];
    api.updateEntry.mockResolvedValue({ ...e1, items });
    const { result } = renderHook(() => useEntries());
    await act(() => result.current.save({ ...e1, items }, "1", vi.fn(), vi.fn()));
    expect(api.updateEntry).toHaveBeenCalledWith("1", expect.objectContaining({ items }));
  });

  it("save failure keeps state, does not call onDone, and toasts the error", async () => {
    api.createEntry.mockRejectedValue(new Error("Validation failed"));
    const toast = vi.fn();
    const onDone = vi.fn();
    const { result } = renderHook(() => useEntries());
    await act(() => result.current.save(e1, null, toast, onDone));
    expect(onDone).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith("Failed to save: Validation failed");
    expect(result.current.syncStatus).toBe("error");
    expect(result.current.saving).toBe(false);
  });

  it("remove deletes an entry locally after the API succeeds", async () => {
    api.fetchEntries.mockResolvedValue([e1, e2]);
    api.deleteEntry.mockResolvedValue({ success: true });
    const { result } = renderHook(() => useEntries());
    await act(() => result.current.connectAndLoad(vi.fn()));
    await act(() => result.current.remove("1", vi.fn()));
    expect(result.current.entries).toEqual([e2]);
    expect(result.current.deletingId).toBeNull();
  });

  it("remove keeps the entry if the API fails", async () => {
    api.fetchEntries.mockResolvedValue([e1]);
    api.deleteEntry.mockRejectedValue(new Error("boom"));
    const toast = vi.fn();
    const { result } = renderHook(() => useEntries());
    await act(() => result.current.connectAndLoad(vi.fn()));
    await act(() => result.current.remove("1", toast));
    expect(result.current.entries).toEqual([e1]);
    expect(toast).toHaveBeenCalledWith("Delete failed: boom");
  });

  it("addLocal puts an already-saved entry at the top without calling the API", () => {
    const { result } = renderHook(() => useEntries());
    const entry = { id: "9", item: "Idli", amount: 80 };
    act(() => result.current.addLocal(entry));
    expect(result.current.entries[0]).toEqual(entry);
  });
});

describe("useEntryForm", () => {
  it("starts blank, populates on startEdit, and resets", () => {
    const { result } = renderHook(() => useEntryForm());
    expect(result.current.form).toEqual(BLANK_FORM);
    expect(result.current.editId).toBeNull();

    act(() => result.current.startEdit(e1));
    expect(result.current.form).toEqual({ ...e1, amount: "50" });
    expect(result.current.editId).toBe("1");

    act(() => result.current.reset());
    expect(result.current.form).toEqual(BLANK_FORM);
    expect(result.current.editId).toBeNull();
  });
});

describe("useToast", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("shows a message then clears it after the duration", () => {
    const { result } = renderHook(() => useToast(1000));
    act(() => result.current.show("Hello"));
    expect(result.current.message).toBe("Hello");
    act(() => vi.advanceTimersByTime(999));
    expect(result.current.message).toBe("Hello");
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.message).toBeNull();
  });
});
