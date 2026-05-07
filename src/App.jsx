import { useToast }         from "./hooks/useToast";
import { useEntries }       from "./hooks/useEntries";
import { useEntryForm }     from "./hooks/useEntryForm";
import { Toast }            from "./components/primitives/Toast";
import { InitScreen }       from "./components/screens/InitScreen";
import { ConnectedShell }   from "./components/screens/ConnectedShell";

export default function App() {
  const toast  = useToast();
  const sheets = useEntries();
  const { form, setForm, editId, startEdit, reset: resetForm } = useEntryForm();

  const isConnected = sheets.initState === "done";

  return (
    <div className="app-root">
      {!isConnected ? (
        <>
          <div className="header" style={{ padding: "20px 20px 20px" }}>
            <div className="header-title">Family<br />Food Tracker</div>
          </div>
          <InitScreen
            onConnect={() => sheets.connectAndLoad(toast.show)}
            loading={sheets.initState === "loading"}
            error={sheets.initError}
          />
        </>
      ) : (
        <ConnectedShell
          sheets={sheets}
          toast={toast}
          form={form}
          setForm={setForm}
          editId={editId}
          startEdit={startEdit}
          resetForm={resetForm}
        />
      )}
      <Toast message={toast.message} />
    </div>
  );
}
