import { CATEGORIES, EMOJI_MAP } from "../../constants";

const CAT_CLASS = {
  "Eat Outside": "cat-eat",
  "Buy Outside": "cat-buy",
  "Order In":    "cat-order",
};

export function CategoryFilter({ value, onChange }) {
  return (
    <div className="filter-row">
      {["All", ...CATEGORIES].map((c) => {
        const cls = CAT_CLASS[c] ?? "";
        return (
          <button
            key={c}
            className={`pill ${cls}${value === c ? " active" : ""}`}
            onClick={() => onChange(c)}
          >
            {EMOJI_MAP[c] || "✨"} {c}
          </button>
        );
      })}
    </div>
  );
}
