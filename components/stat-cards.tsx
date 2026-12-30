// Four number cards, counted from this office's audit log (real data, nothing made up).
// Each card has its own colour and icon, and a bar with its share of all decisions.
import type { AuditRow } from "./audit-log";
import { AlertIcon, CheckIcon, CloseIcon, SendIcon } from "./icons";

const TONES = {
  emerald: { icon: "text-emerald-300 bg-emerald-500/10 ring-emerald-500/30", glow: "from-emerald-500/[0.10]", bar: "bg-emerald-400", line: "hover:border-emerald-500/40" },
  red: { icon: "text-red-300 bg-red-500/10 ring-red-500/30", glow: "from-red-500/[0.10]", bar: "bg-red-400", line: "hover:border-red-500/40" },
  slate: { icon: "text-slate-200 bg-white/[0.06] ring-white/15", glow: "from-white/[0.06]", bar: "bg-slate-300", line: "hover:border-white/30" },
  amber: { icon: "text-amber-300 bg-amber-500/10 ring-amber-500/30", glow: "from-amber-500/[0.10]", bar: "bg-amber-400", line: "hover:border-amber-500/40" },
};

export function StatCards({ rows }: { rows: AuditRow[] }) {
  const count = (action: string) => rows.filter((r) => r.action === action).length;
  const total = rows.length;
  const cards = [
    { label: "Approved", value: count("approved"), note: "sales recorded", Icon: CheckIcon, tone: TONES.emerald },
    { label: "Rejected", value: count("rejected"), note: "sales stopped", Icon: CloseIcon, tone: TONES.red },
    { label: "Messages sent", value: count("message-sent"), note: "to other offices", Icon: SendIcon, tone: TONES.slate },
    { label: "With warnings", value: rows.filter((r) => r.warnings.length > 0).length, note: "decisions", Icon: AlertIcon, tone: TONES.amber },
  ];

  return (
    <div className="flex flex-col gap-3">
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Numbers for this office">
        {cards.map(({ label, value, note, Icon, tone }) => {
          const share = total > 0 ? Math.round((value / total) * 100) : 0;
          return (
            <div
              key={label}
              className={`relative overflow-hidden rounded-xl border border-white/10 bg-[#0d0d0d] p-5 transition duration-300 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${tone.line}`}
            >
              <div aria-hidden className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${tone.glow} to-transparent`} />
              <div className="relative flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-300">{label}</p>
                <span className={`grid h-9 w-9 place-items-center rounded-lg ring-1 ${tone.icon}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="relative mt-4 text-5xl font-bold tracking-tight text-white tabular-nums">{value}</p>
              <p className="relative mt-1 text-sm text-slate-500">
                {note}
                {total > 0 && <span className="text-slate-600"> · {share}%</span>}
              </p>
              <div className="relative mt-4 h-1 overflow-hidden rounded-full bg-white/[0.06]" aria-hidden>
                <div className={`h-full rounded-full ${tone.bar} transition-[width] duration-700 motion-reduce:transition-none`} style={{ width: `${share}%` }} />
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
