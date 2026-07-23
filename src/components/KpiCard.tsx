export function KpiCard({
  title,
  value,
  sub,
  tone = "neutral",
}: {
  title: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: "neutral" | "pos" | "neg" | "brass";
}) {
  const toneClass =
    tone === "pos" ? "text-pos" : tone === "neg" ? "text-neg" : tone === "brass" ? "text-brass" : "text-ink";
  return (
    <div className="card p-4">
      <div className="text-xs uppercase tracking-wider text-muted">{title}</div>
      <div className={`mt-2 font-mono text-2xl font-medium leading-tight ${toneClass}`}>{value}</div>
      {sub && <div className="mt-1 text-xs text-muted">{sub}</div>}
    </div>
  );
}
