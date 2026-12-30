// A small coloured label for a status: green = OK, red = warning, amber = waiting, blue = running, grey = info.
const TONES = {
  ok: "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30",
  warn: "bg-red-500/10 text-red-300 ring-red-500/30",
  wait: "bg-amber-500/10 text-amber-300 ring-amber-500/30",
  run: "bg-blue-500/10 text-blue-300 ring-blue-500/30",
  info: "bg-white/5 text-slate-300 ring-white/15",
};

export type Tone = keyof typeof TONES;

export function StatusPill({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-sm font-medium whitespace-nowrap ring-1 ring-inset ${TONES[tone]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  );
}
