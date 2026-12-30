// A dark panel with a thin header bar (like the "Deployment Details" box on vercel.com/agent).
// attention = amber border: the notary must decide something here.
export function Panel({
  head,
  right,
  attention = false,
  role,
  children,
}: {
  head: React.ReactNode;
  right?: React.ReactNode;
  attention?: boolean;
  role?: "alert" | "status";
  children: React.ReactNode;
}) {
  return (
    <section
      role={role}
      className={`overflow-hidden rounded-xl border bg-[#0d0d0d] ${
        attention ? "border-amber-400/60 shadow-[0_0_0_4px_rgba(251,191,36,0.08)]" : "border-white/10"
      }`}
    >
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 bg-white/[0.02] px-5 py-3">
        {head}
        {right && <div className="ml-auto flex flex-wrap items-center gap-2">{right}</div>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}
