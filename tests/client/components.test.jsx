import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HomeView }     from "../../src/components/screens/HomeView";
import { StatsView }    from "../../src/components/screens/StatsView";
import { EntryCard }    from "../../src/components/entries/EntryCard";
import { AddForm }      from "../../src/components/form/AddForm";
import { CalendarGrid } from "../../src/components/calendar/CalendarGrid";
import { SummaryStrip } from "../../src/components/filters/SummaryStrip";
import { InitScreen }   from "../../src/components/screens/InitScreen";
import { getAccessKey, setAccessKey } from "../../src/api/accessKey";

const entries = [
  { id: "1", category: "Eat Outside", member: "Dad", item: "Dosa",  amount: 50,  date: "2024-01-01", note: "" },
  { id: "2", category: "Order In",    member: "Mom", item: "Pizza", amount: 300, date: "2024-01-03", note: "extra cheese" },
  { id: "3", category: "Order In",    member: "Dad", item: "Momos", amount: 150, date: "2024-01-02", note: "" },
];

describe("SummaryStrip", () => {
  it("pluralises entries and formats the total", () => {
    const { rerender } = render(<SummaryStrip count={1} total={5} />);
    expect(screen.getByText("1 entry")).toBeInTheDocument();
    rerender(<SummaryStrip count={3} total={12.3} />);
    expect(screen.getByText("3 entries")).toBeInTheDocument();
    expect(screen.getByText("₹12.30")).toBeInTheDocument();
  });
});

describe("EntryCard", () => {
  it("lists a bill's items under it, with quantities and prices", () => {
    const bill = {
      ...entries[0], item: "Hotel Saravana", amount: 230,
      items: [{ name: "Masala Dosa", quantity: 2, amount: 160 }, { name: "Water", quantity: 1, amount: 0 }],
    };
    render(<EntryCard entry={bill} onEdit={vi.fn()} onDelete={vi.fn()} deleting={false} />);
    const list = screen.getByRole("list", { name: "Items on this bill" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("2×Masala Dosa₹160.00");
    expect(rows[1]).toHaveTextContent(/^Water$/);
    expect(screen.getByText("₹230.00")).toBeInTheDocument();
  });

  it("shows no item list for an entry without items", () => {
    render(<EntryCard entry={entries[0]} onEdit={vi.fn()} onDelete={vi.fn()} deleting={false} />);
    expect(screen.queryByRole("list", { name: "Items on this bill" })).not.toBeInTheDocument();
  });

  it("renders item, amount and note and wires up actions", async () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(<EntryCard entry={entries[1]} onEdit={onEdit} onDelete={onDelete} deleting={false} />);
    expect(screen.getByText("Pizza")).toBeInTheDocument();
    expect(screen.getByText("₹300.00")).toBeInTheDocument();
    expect(screen.getByText('"extra cheese"')).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onEdit).toHaveBeenCalled();
    expect(onDelete).toHaveBeenCalledWith("2");
  });

  it("disables actions while deleting", () => {
    render(<EntryCard entry={entries[0]} onEdit={vi.fn()} onDelete={vi.fn()} deleting />);
    expect(screen.getByRole("button", { name: "Edit" })).toBeDisabled();
  });
});

describe("HomeView", () => {
  it("shows all entries newest-first with a combined total", () => {
    const { container } = render(<HomeView entries={entries} onEdit={vi.fn()} onDelete={vi.fn()} deletingId={null} />);
    expect(screen.getByText("3 entries")).toBeInTheDocument();
    expect(screen.getByText("₹500.00")).toBeInTheDocument();
    const names = [...container.querySelectorAll(".entry-name")].map((n) => n.textContent);
    expect(names).toEqual(["Pizza", "Momos", "Dosa"]);
  });

  it("filters by category and member", async () => {
    render(<HomeView entries={entries} onEdit={vi.fn()} onDelete={vi.fn()} deletingId={null} />);
    await userEvent.click(screen.getByRole("button", { name: /Order In/ }));
    expect(screen.getByText("2 entries")).toBeInTheDocument();
    expect(screen.queryByText("Dosa")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Dad" }));
    expect(screen.getByText("1 entry")).toBeInTheDocument();
    expect(screen.getByText("Momos")).toBeInTheDocument();
    expect(screen.queryByText("Pizza")).not.toBeInTheDocument();
  });

  it("passes the full entry to onEdit", async () => {
    const onEdit = vi.fn();
    render(<HomeView entries={entries} onEdit={onEdit} onDelete={vi.fn()} deletingId={null} />);
    const card = screen.getByText("Dosa").closest(".entry-card");
    await userEvent.click(within(card).getByRole("button", { name: "Edit" }));
    expect(onEdit).toHaveBeenCalledWith(entries[0]);
  });
});

describe("StatsView", () => {
  it("computes grand total and per-category totals", () => {
    const { container } = render(<StatsView entries={entries} />);
    expect(container.querySelector(".gt-amount")).toHaveTextContent("₹500.00");
    const cards = [...container.querySelectorAll(".stat-card")];
    const orderIn = cards.find((c) => c.querySelector(".stat-name").textContent === "Order In");
    expect(orderIn.querySelector(".stat-amount")).toHaveTextContent("₹450.00");
    expect(orderIn.querySelector(".stat-count")).toHaveTextContent("2 entries");
    expect(orderIn.querySelector(".stat-bar").style.width).toBe("90%");
  });

  it("sorts members by total, highest first", () => {
    const { container } = render(<StatsView entries={entries} />);
    const sections = container.querySelectorAll(".stat-card");
    const memberNames = [...sections].slice(3).map((c) => c.querySelector(".stat-name").textContent);
    expect(memberNames.slice(0, 2)).toEqual(["Mom", "Dad"]);
  });

  it("handles no entries without dividing by zero", () => {
    const { container } = render(<StatsView entries={[]} />);
    expect(container.querySelector(".gt-amount")).toHaveTextContent("₹0.00");
    container.querySelectorAll(".stat-bar").forEach((b) => expect(b.style.width).toBe("0%"));
  });
});

describe("AddForm", () => {
  const form = { category: "Eat Outside", member: "Dad", item: "", amount: "", date: "2024-01-01", note: "" };

  it("shows add vs edit titles", () => {
    const { rerender } = render(<AddForm form={form} setForm={vi.fn()} editId={null} onSave={vi.fn()} onCancel={vi.fn()} saving={false} />);
    expect(screen.getByRole("button", { name: /Add Entry/ })).toBeInTheDocument();
    rerender(<AddForm form={form} setForm={vi.fn()} editId="1" onSave={vi.fn()} onCancel={vi.fn()} saving={false} />);
    expect(screen.getByRole("button", { name: /Save Changes/ })).toBeInTheDocument();
  });

  it("updates form fields via setForm updaters", async () => {
    let state = form;
    const setForm = vi.fn((fn) => { state = fn(state); });
    render(<AddForm form={form} setForm={setForm} editId={null} onSave={vi.fn()} onCancel={vi.fn()} saving={false} />);
    await userEvent.type(screen.getByPlaceholderText("e.g. Ramen at Ichiban"), "X");
    expect(state.item).toBe("X");
    await userEvent.click(screen.getByRole("button", { name: "Mom" }));
    expect(state.member).toBe("Mom");
  });

  it("does not offer 'Everyone' as a member and disables buttons while saving", () => {
    render(<AddForm form={form} setForm={vi.fn()} editId={null} onSave={vi.fn()} onCancel={vi.fn()} saving />);
    expect(screen.queryByRole("button", { name: "Everyone" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  });
});

describe("CalendarGrid", () => {
  it("lays out the month with leading blanks and marks state classes", async () => {
    const onSelect = vi.fn();
    // Feb 2024 starts on Thursday (4 blanks) and has 29 days
    const { container } = render(
      <CalendarGrid
        year={2024}
        month={1}
        byDate={{ "2024-02-10": [{}] }}
        todayISO="2024-02-15"
        selectedDate="2024-02-10"
        onSelect={onSelect}
      />
    );
    expect(container.querySelectorAll(".cal-day.empty")).toHaveLength(4);
    const days = container.querySelectorAll("button.cal-day");
    expect(days).toHaveLength(29);
    expect(days[9]).toHaveClass("selected", "has-entries");
    expect(days[14]).toHaveClass("today");
    expect(days[15]).toHaveClass("future");
    await userEvent.click(days[0]);
    expect(onSelect).toHaveBeenCalledWith("2024-02-01");
  });
});

describe("InitScreen", () => {
  it("saves the typed family access key before connecting", async () => {
    localStorage.clear();
    const onConnect = vi.fn(() => expect(getAccessKey()).toBe("our-key"));
    render(<InitScreen onConnect={onConnect} loading={false} error={null} />);
    const input = screen.getByLabelText("Family access key");
    expect(input).toHaveAttribute("type", "password");
    await userEvent.type(input, "our-key");
    await userEvent.click(screen.getByRole("button", { name: /Connect/ }));
    expect(onConnect).toHaveBeenCalledTimes(1);
  });

  it("prefills a previously saved key", () => {
    setAccessKey("saved-key");
    render(<InitScreen onConnect={vi.fn()} loading={false} error={null} />);
    expect(screen.getByLabelText("Family access key")).toHaveValue("saved-key");
    localStorage.clear();
  });
});
