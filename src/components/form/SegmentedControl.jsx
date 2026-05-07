const CAT_CLS = {
  "Eat Outside": "seg-eat",
  "Buy Outside": "seg-buy",
  "Order In":    "seg-order",
};

export function SegmentedControl({ label, options, value, onChange, renderLabel }) {
  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <div className="seg-control">
        {options.map((o) => {
          const catCls = CAT_CLS[o] ?? "";
          const isActive = value === o;
          return (
            <button
              key={o}
              className={`seg-btn ${catCls}${isActive ? " active" : ""}`}
              onClick={() => onChange(o)}
            >
              {renderLabel ? renderLabel(o) : o}
            </button>
          );
        })}
      </div>
    </div>
  );
}
