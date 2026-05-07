import { MEMBERS } from "../../constants";

export function MemberFilter({ value, onChange }) {
  return (
    <div className="filter-row">
      {MEMBERS.map((m) => (
        <button
          key={m}
          className={`pill${value === m ? " active" : ""}`}
          onClick={() => onChange(m)}
        >
          {m}
        </button>
      ))}
    </div>
  );
}
