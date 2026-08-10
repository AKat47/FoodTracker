import { useState }     from "react";
import { AppHeader }    from "../layout/AppHeader";
import { TabBar }       from "../layout/TabBar";
import { FAB }          from "../layout/FAB";
import { HomeView }     from "./HomeView";
import { CalendarView } from "./CalendarView";
import { StatsView }    from "./StatsView";
import { AddForm }      from "../form/AddForm";
import { ScanView }     from "../scan/ScanView";

export function ConnectedShell({ sheets, toast, form, setForm, editId, startEdit, resetForm }) {
  const [view, setView] = useState("home");

  const grandTotal = sheets.entries.reduce((s, e) => s + Number(e.amount), 0);

  const handleSave = () => {
    if (!form.item.trim() || !form.amount || isNaN(Number(form.amount))) {
      toast.show("Please fill item and a valid amount");
      return;
    }
    sheets.save(form, editId, toast.show, () => {
      resetForm();
      setView("home");
    });
  };

  const handleEdit   = (entry) => { startEdit(entry); setView("add"); };
  const handleCancel = ()      => { resetForm(); setView("home"); };
  const openAdd      = ()      => { resetForm(); setView("add"); };

  // After scan saves, refresh entries and go home
  const handleScanSaved = () => {
    sheets.refresh(toast.show);
    setView("home");
  };

  return (
    <>
      <div className="header">
        <AppHeader
          grandTotal={grandTotal}
          syncStatus={sheets.syncStatus}
          onRefresh={() => sheets.refresh(toast.show)}
        />
        <TabBar
          view={view === "add" ? "home" : view}
          onChange={(v) => { resetForm(); setView(v); }}
        />
      </div>

      {view === "home"  && (
        <HomeView
          entries={sheets.entries}
          onEdit={handleEdit}
          onDelete={(id) => sheets.remove(id, toast.show)}
          deletingId={sheets.deletingId}
        />
      )}
      {view === "calendar" && <CalendarView entries={sheets.entries} />}
      {view === "stats" && <StatsView entries={sheets.entries} />}
      {view === "scan"  && <ScanView onSaved={handleScanSaved} />}
      {view === "add"   && (
        <AddForm
          form={form}
          setForm={setForm}
          editId={editId}
          onSave={handleSave}
          onCancel={handleCancel}
          saving={sheets.saving}
        />
      )}

      {view !== "add" && view !== "scan" && <FAB onClick={openAdd} />}
    </>
  );
}
