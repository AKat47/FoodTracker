import { CATEGORIES, MEMBERS } from "../../constants";
import { GrandTotalCard }      from "../stats/GrandTotalCard";
import { StatSection }         from "../stats/StatSection";

const CAT_META = {
  "Eat Outside": { icon: "🍽️", color: "#FF6B47" },
  "Buy Outside": { icon: "🛍️", color: "#3D7CC9" },
  "Order In":    { icon: "📦", color: "#5B8E5A" },
};

const MEMBER_COLORS = ["#FF6B47", "#FFB800", "#5B8E5A", "#3D7CC9", "#B85FB5"];

export function StatsView({ entries }) {
  const grandTotal = entries.reduce((s, e) => s + Number(e.amount), 0);
  const pct = (n) => (grandTotal ? (n / grandTotal) * 100 : 0);

  const categoryRows = CATEGORIES.map((cat) => {
    const subset = entries.filter((e) => e.category === cat);
    const total  = subset.reduce((s, e) => s + Number(e.amount), 0);
    const meta   = CAT_META[cat] ?? { icon: "🍴", color: "#FFB800" };
    return { key: cat, icon: meta.icon, name: cat, count: subset.length, total, pct: pct(total), barColor: meta.color };
  });

  const memberRows = MEMBERS.filter((m) => m !== "Everyone")
    .map((m, i) => {
      const subset = entries.filter((e) => e.member === m);
      const total  = subset.reduce((s, e) => s + Number(e.amount), 0);
      return { key: m, icon: "👤", name: m, count: subset.length, total, pct: pct(total), barColor: MEMBER_COLORS[i % MEMBER_COLORS.length] };
    })
    .sort((a, b) => b.total - a.total);

  return (
    <div className="content">
      <GrandTotalCard total={grandTotal} count={entries.length} />
      <StatSection title="By Category" rows={categoryRows} />
      <StatSection title="By Member"   rows={memberRows}   />
    </div>
  );
}
