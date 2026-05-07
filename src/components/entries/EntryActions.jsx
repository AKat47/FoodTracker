import { Spinner } from "../primitives/Spinner";

export function EntryActions({ onEdit, onDelete, deleting }) {
  return (
    <div className="entry-actions">
      <button className="action-btn edit-btn" onClick={onEdit} disabled={deleting}>
        Edit
      </button>
      <button className="action-btn del-btn" onClick={onDelete} disabled={deleting}>
        {deleting ? <Spinner /> : "Delete"}
      </button>
    </div>
  );
}
