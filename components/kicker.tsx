// A section label: a small coloured square and uppercase mono text (Cassivelle style), for example "■ WHAT HUBSO DOES".
const COLORS = { lime: "text-lime-300 bg-lime-300", amber: "text-amber-300 bg-amber-300", red: "text-red-400 bg-red-400", slate: "text-slate-400 bg-slate-400" };

export function Kicker({ color = "lime", children }: { color?: keyof typeof COLORS; children: React.ReactNode }) {
  const [text, dot] = COLORS[color].split(" ");
  return (
    <p className={`flex items-center gap-2.5 font-mono text-xs font-medium tracking-[0.22em] uppercase ${text}`}>
      <span className={`h-1.5 w-1.5 shrink-0 ${dot}`} aria-hidden />
      {children}
    </p>
  );
}
