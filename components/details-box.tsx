// The detail warnings that checkContract found in code (missing boundary, witness ID, tax receipt, price, hidden text).
// The labels are in Somali. The warning texts come from the code in agent/ and are shown as they are.
import { StatusPill } from "./status-pill";

export type DetailWarning = { code: string; text: string };

export function DetailsBox({ warnings }: { warnings: DetailWarning[] }) {
  return (
    <section role={warnings.length > 0 ? "alert" : "status"}>
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-sm text-slate-500">Contract details</h3>
        {warnings.length === 0 ? <StatusPill tone="ok">Nothing missing</StatusPill> : <StatusPill tone="warn">{warnings.length} warning{warnings.length === 1 ? "" : "s"}</StatusPill>}
      </div>
      {warnings.length === 0 ? (
        <p className="mt-3 text-lg text-slate-300">No missing details found.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {warnings.map((w) => (
            <li key={w.code + w.text} className="flex gap-3 rounded-lg border border-white/10 bg-white/[0.02] px-4 py-3 text-lg text-slate-200">
              <span className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-red-500" aria-hidden />
              <span>{w.text}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
