// One step in the agent timeline: a tool call and its result. Every tool call is shown; none is hidden.
import { getToolName, type DynamicToolUIPart, type ToolUIPart } from "ai";
import { ChevronIcon } from "./icons";
import { StatusPill, type Tone } from "./status-pill";

// Plain names for the tools, so the notary understands each step.
const LABELS: Record<string, string> = {
  readContract: "Read the contract",
  searchPlot: "Search all offices",
  checkChain: "Check the chain",
  checkContract: "Check the details",
  draftMessage: "Draft a message",
  sendMessage: "Send the message",
  recordSale: "Record the sale",
};

const DOTS: Record<Tone, string> = {
  ok: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/40",
  warn: "bg-red-500/15 text-red-300 ring-red-500/40",
  wait: "bg-amber-500/15 text-amber-300 ring-amber-500/40",
  run: "bg-blue-500/15 text-blue-300 ring-blue-500/40",
  info: "bg-white/5 text-slate-300 ring-white/20",
};

function show(value: unknown) {
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

export function statusOf(part: ToolUIPart | DynamicToolUIPart): { tone: Tone; label: string } {
  if (part.state === "approval-requested") return { tone: "wait", label: "Waiting for your decision" };
  if (part.state === "approval-responded") return part.approval.approved ? { tone: "ok", label: "Approved" } : { tone: "warn", label: "Rejected" };
  if (part.state === "output-available") return { tone: "ok", label: "Done" };
  if (part.state === "output-error") return { tone: "warn", label: "Error" };
  if (part.state === "output-denied") return { tone: "warn", label: "Rejected: not done" };
  return { tone: "run", label: "Running…" };
}

export function ToolStep({ part, number, last }: { part: ToolUIPart | DynamicToolUIPart; number: number; last: boolean }) {
  const name = getToolName(part);
  const status = statusOf(part);

  return (
    <li className="relative flex gap-4 pb-3">
      {!last && <span className="absolute top-9 left-[15px] h-[calc(100%-2.25rem)] w-px bg-white/10" aria-hidden />}
      <span className={`relative mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full font-mono text-sm font-semibold ring-1 ${DOTS[status.tone]}`}>{number}</span>
      <details className="group min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.02] open:bg-white/[0.04]" open={part.state === "output-error"}>
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-4 py-2.5 [&::-webkit-details-marker]:hidden">
          <ChevronIcon className="h-4 w-4 shrink-0 text-slate-500 transition group-open:rotate-90" />
          <span className="text-lg font-medium text-white">{LABELS[name] ?? name}</span>
          <code className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-xs text-slate-300">{name}</code>
          <span className="ml-auto">
            <StatusPill tone={status.tone}>{status.label}</StatusPill>
          </span>
        </summary>
        <dl className="grid max-h-96 grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3 overflow-y-auto border-t border-white/10 px-4 py-4 text-sm">
          <dt className="font-semibold text-slate-500">Input</dt>
          <dd className="font-mono break-words whitespace-pre-wrap text-slate-300">{show(part.input)}</dd>
          {part.state === "output-available" && (
            <>
              <dt className="font-semibold text-slate-500">Result</dt>
              <dd className="font-mono break-words whitespace-pre-wrap text-slate-300">{show(part.output)}</dd>
            </>
          )}
          {part.state === "output-error" && (
            <>
              <dt className="font-semibold text-red-400">Error</dt>
              <dd className="break-words whitespace-pre-wrap text-red-300">{part.errorText}</dd>
            </>
          )}
        </dl>
      </details>
    </li>
  );
}
