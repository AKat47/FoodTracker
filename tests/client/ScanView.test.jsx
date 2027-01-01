import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../../src/api/mongoApi", () => ({ createEntry: vi.fn(), scanReceipt: vi.fn() }));
vi.mock("../../src/utils/image", () => ({
  shrinkPhoto: vi.fn().mockResolvedValue({ image: "QUJD", mediaType: "image/jpeg" }),
}));

import { createEntry, scanReceipt } from "../../src/api/mongoApi";
import { shrinkPhoto } from "../../src/utils/image";
import { ScanView }    from "../../src/components/scan/ScanView";

const photo = () => new File(["x"], "bill.png", { type: "image/png" });

const SCAN = {
  merchant: "Hotel Saravana",
  date:     "2026-12-30",
  total:    180,
  category: "Eat Outside",
  items:    [
    { name: "Masala Dosa",   quantity: 2, amount: 140 },
    { name: "Filter Coffee", quantity: 1, amount: 40 },
  ],
};

async function pickPhoto(user) {
  await user.upload(screen.getByTestId("scan-file"), photo());
  await screen.findByText(/Review & confirm/);
}

describe("ScanView", () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => "blob:bill");
    URL.revokeObjectURL = vi.fn();
    createEntry.mockReset();
    scanReceipt.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it("reads the bill and fills in the form, with the items in the note", async () => {
    scanReceipt.mockResolvedValue(SCAN);
    const user = userEvent.setup();
    render(<ScanView />);
    await pickPhoto(user);

    expect(shrinkPhoto).toHaveBeenCalled();
    expect(scanReceipt).toHaveBeenCalledWith({ image: "QUJD", mediaType: "image/jpeg" });
    expect(screen.getByText(/Filled in from the bill/)).toBeInTheDocument();
    expect(screen.getByLabelText("WHAT WAS IT?")).toHaveValue("Hotel Saravana");
    expect(screen.getByLabelText("AMOUNT (₹)")).toHaveValue(180);
    expect(screen.getByLabelText("DATE")).toHaveValue("2026-12-30");
    expect(screen.getByLabelText("NOTE")).toHaveValue("2× Masala Dosa ₹140, Filter Coffee ₹40");
  });

  it("shows a reading state while the bill is being read", async () => {
    let finish;
    scanReceipt.mockReturnValue(new Promise((r) => { finish = r; }));
    const user = userEvent.setup();
    render(<ScanView />);
    await user.upload(screen.getByTestId("scan-file"), photo());
    expect(await screen.findByText(/Reading the shop, date, total and items/)).toBeInTheDocument();
    finish(SCAN);
    expect(await screen.findByText(/Review & confirm/)).toBeInTheDocument();
  });

  it("falls back to a blank form with the reason when reading fails", async () => {
    scanReceipt.mockRejectedValue(new Error("Couldn't read that bill. Try a clearer photo."));
    const user = userEvent.setup();
    render(<ScanView />);
    await pickPhoto(user);
    expect(screen.getByRole("alert")).toHaveTextContent(/Couldn't read that bill.*Fill in the details by hand/);
    expect(screen.getByLabelText("WHAT WAS IT?")).toHaveValue("");
  });

  it("ignores a reading that finishes after Cancel", async () => {
    let finish;
    scanReceipt.mockReturnValue(new Promise((r) => { finish = r; }));
    const user = userEvent.setup();
    render(<ScanView />);
    await user.upload(screen.getByTestId("scan-file"), photo());
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    finish(SCAN);
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.getByText("Tap to scan a bill")).toBeInTheDocument();
  });

  it("saves one entry with a numeric amount and stays on the saved screen", async () => {
    scanReceipt.mockResolvedValue(SCAN);
    const created = { id: "9", item: "Hotel Saravana" };
    createEntry.mockResolvedValue(created);
    const onSaved = vi.fn();
    const onDone  = vi.fn();
    const user = userEvent.setup();
    render(<ScanView onSaved={onSaved} onDone={onDone} />);

    await pickPhoto(user);
    await user.click(screen.getByRole("button", { name: "Save entry →" }));

    expect(createEntry).toHaveBeenCalledTimes(1);
    expect(createEntry).toHaveBeenCalledWith(expect.objectContaining({
      item: "Hotel Saravana", amount: 180, date: "2026-12-30",
      note: "2× Masala Dosa ₹140, Filter Coffee ₹40",
    }));
    expect(onSaved).toHaveBeenCalledWith(created);
    expect(await screen.findByText("Entry saved!")).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Back to log" }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("shows a toast and keeps the form when saving fails", async () => {
    scanReceipt.mockResolvedValue(SCAN);
    createEntry.mockRejectedValue(new Error("Access key missing or incorrect"));
    const showToast = vi.fn();
    const onSaved   = vi.fn();
    const user = userEvent.setup();
    render(<ScanView showToast={showToast} onSaved={onSaved} />);

    await pickPhoto(user);
    await user.click(screen.getByRole("button", { name: "Save entry →" }));

    expect(showToast).toHaveBeenCalledWith("Failed to save: Access key missing or incorrect");
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByLabelText("WHAT WAS IT?")).toHaveValue("Hotel Saravana");
  });

  it("defaults the date to the local day when the bill has none", async () => {
    // 1 Jan 2027 02:00 local. In IST the UTC date is still 31 Dec 2026.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2027, 0, 1, 2, 0));
    scanReceipt.mockResolvedValue({ ...SCAN, date: "" });
    const user = userEvent.setup();
    render(<ScanView />);
    await pickPhoto(user);
    expect(screen.getByLabelText("DATE")).toHaveValue("2027-01-01");
  });

  it("offers the shared family members, without the Everyone filter option", async () => {
    scanReceipt.mockResolvedValue(SCAN);
    const user = userEvent.setup();
    render(<ScanView />);
    await pickPhoto(user);
    for (const m of ["Dad", "Mom", "Kid 1", "Kid 2"]) {
      expect(screen.getByRole("button", { name: m })).toBeInTheDocument();
    }
    expect(screen.queryByRole("button", { name: "Everyone" })).not.toBeInTheDocument();
  });

  it("frees the photo's object URL on Retake", async () => {
    scanReceipt.mockResolvedValue(SCAN);
    const user = userEvent.setup();
    render(<ScanView />);
    await pickPhoto(user);
    await user.click(screen.getByRole("button", { name: "↩ Retake" }));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:bill");
    expect(screen.getByText("Tap to scan a bill")).toBeInTheDocument();
  });
});
