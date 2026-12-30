// Four number cards, counted from this office's audit log. Labels in Somali.
import type { AuditRow } from "./audit-log";

export function StatCards({ rows }: { rows: AuditRow[] }) {
  const count = (action: string) => rows.filter((r) => r.action === action).length;
  const cards = [
    { label: "Approved", value: count("approved"), note: "sales recorded", dot: "bg-emerald-400" },
    { label: "Rejected", value: count("rejected"), note: "sales stopped", dot: "bg-red-500" },
    { label: "Messages sent", value: count("message-sent"), note: "to other offices", dot: "bg-slate-300" },
    { label: "With warnings", value: rows.filter((r) => r.warnings.length > 0).length, note: "decisions", dot: "bg-amber-400" },
  ];
  return (
    <section className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 lg:grid-cols-4" aria-label="Numbers for this office">
      {cards.map((c) => (
        <div key={c.label} className="bg-[#0d0d0d] p-5">
          <p className="flex items-center gap-2 text-sm text-slate-400">
            <span className={`h-2 w-2 rounded-full ${c.dot}`} aria-hidden />
            {c.label}
          </p>
          <p className="mt-3 font-mono text-5xl text-white tabular-nums">{c.value}</p>
          <p className="mt-1 text-sm text-slate-500">{c.note}</p>
        </div>
      ))}
    </section>
  );
}
