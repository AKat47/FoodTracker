import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../../src/api/mongoApi", () => ({ createEntry: vi.fn() }));

import { createEntry } from "../../src/api/mongoApi";
import { ScanView }    from "../../src/components/scan/ScanView";

const photo = () => new File(["x"], "bill.png", { type: "image/png" });

async function pickPhoto(user) {
  await user.upload(screen.getByTestId("scan-file"), photo());
}

async function fillForm(user) {
  await user.type(screen.getByLabelText("WHAT WAS IT?"), "Idli");
  await user.type(screen.getByLabelText("AMOUNT (₹)"), "80");
}

describe("ScanView", () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => "blob:bill");
    URL.revokeObjectURL = vi.fn();
    createEntry.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it("goes straight to the form after a photo is picked, with no fake detection", async () => {
    const user = userEvent.setup();
    render(<ScanView />);
    await pickPhoto(user);
    expect(screen.getByAltText("Receipt photo")).toBeInTheDocument();
    expect(screen.getByLabelText("WHAT WAS IT?")).toHaveValue("");
    expect(screen.queryByText(/Merchant ·|Total ·|Reading bill/)).not.toBeInTheDocument();
  });

  it("saves with a numeric amount, stays on the saved screen, and only leaves on Back to log", async () => {
    const user = userEvent.setup();
    const created = { id: "9", item: "Idli" };
    createEntry.mockResolvedValue(created);
    const onSaved = vi.fn();
    const onDone  = vi.fn();
    render(<ScanView onSaved={onSaved} onDone={onDone} />);

    await pickPhoto(user);
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Save entry →" }));

    expect(createEntry).toHaveBeenCalledWith(expect.objectContaining({ item: "Idli", amount: 80 }));
    expect(onSaved).toHaveBeenCalledWith(created);
    expect(await screen.findByText("Entry saved!")).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Back to log" }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("shows a toast and keeps the form when saving fails", async () => {
    const user = userEvent.setup();
    createEntry.mockRejectedValue(new Error("Access key missing or incorrect"));
    const showToast = vi.fn();
    const onSaved   = vi.fn();
    render(<ScanView showToast={showToast} onSaved={onSaved} />);

    await pickPhoto(user);
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Save entry →" }));

    expect(showToast).toHaveBeenCalledWith("Failed to save: Access key missing or incorrect");
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByLabelText("WHAT WAS IT?")).toHaveValue("Idli");
  });

  it("defaults the date to the local day, not the UTC day", async () => {
    // 1 Jan 2027 02:00 local. In IST the UTC date is still 31 Dec 2026.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2027, 0, 1, 2, 0));
    const user = userEvent.setup();
    render(<ScanView />);
    await pickPhoto(user);
    expect(screen.getByLabelText("DATE")).toHaveValue("2027-01-01");
  });

  it("offers the shared family members, without the Everyone filter option", async () => {
    const user = userEvent.setup();
    render(<ScanView />);
    await pickPhoto(user);
    for (const m of ["Dad", "Mom", "Kid 1", "Kid 2"]) {
      expect(screen.getByRole("button", { name: m })).toBeInTheDocument();
    }
    expect(screen.queryByRole("button", { name: "Everyone" })).not.toBeInTheDocument();
  });

  it("frees the photo's object URL on Retake", async () => {
    const user = userEvent.setup();
    render(<ScanView />);
    await pickPhoto(user);
    await user.click(screen.getByRole("button", { name: "↩ Retake" }));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:bill");
    expect(screen.getByText("Tap to add a receipt photo")).toBeInTheDocument();
  });
});
