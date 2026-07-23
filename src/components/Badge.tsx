export function Badge({
  children,
  tone = "muted",
}: {
  children: React.ReactNode;
  tone?: "pos" | "neg" | "brass" | "muted";
}) {
  const cls = {
    pos: "bg-pos/15 text-pos",
    neg: "bg-neg/15 text-neg",
    brass: "bg-brass/15 text-brass",
    muted: "bg-line/40 text-muted",
  }[tone];
  return (
    <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-[11px] font-medium ${cls}`}>
      {children}
    </span>
  );
}
