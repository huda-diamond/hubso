// The 7 tools of the agent as a connected timeline. Before a check it explains how Hubso works.
// During a check each real tool step lights up while it runs (soft ring), turns green when done, and the line to the next step fills in.
// The agent (the AI) decides which tools to call: tools it did not need stay grey ("Not needed").
// All animation stops when the computer asks for reduced motion (motion-reduce).
import { DocIcon, LinkIcon, ListCheckIcon, PenIcon, SaveIcon, SearchIcon, SendIcon } from "./icons";

export type StepState = "idle" | "running" | "done" | "waiting" | "rejected" | "error" | "skipped";

export const TOOLS = [
  { name: "readContract", label: "Read the contract", Icon: DocIcon, approval: false },
  { name: "searchPlot", label: "Search all offices", Icon: SearchIcon, approval: false },
  { name: "checkChain", label: "Check the chain", Icon: LinkIcon, approval: false },
  { name: "checkContract", label: "Check the details", Icon: ListCheckIcon, approval: false },
  { name: "draftMessage", label: "Draft a message", Icon: PenIcon, approval: false },
  { name: "sendMessage", label: "Send the message", Icon: SendIcon, approval: true },
  { name: "recordSale", label: "Record the sale", Icon: SaveIcon, approval: true },
];

const LOOK: Record<StepState, { node: string; note: string; text: string }> = {
  idle: { node: "bg-[#0d0d0d] text-slate-400 ring-white/15", note: "", text: "text-slate-500" },
  running: { node: "bg-blue-500/20 text-blue-200 ring-blue-400 shadow-[0_0_28px_rgba(59,130,246,0.55)]", note: "Running…", text: "text-blue-300" },
  done: { node: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/60 shadow-[0_0_18px_rgba(16,185,129,0.25)]", note: "Done", text: "text-emerald-300" },
  waiting: { node: "bg-amber-500/20 text-amber-200 ring-amber-400 shadow-[0_0_28px_rgba(245,158,11,0.5)]", note: "Your decision", text: "text-amber-300" },
  rejected: { node: "bg-red-500/15 text-red-300 ring-red-500/60", note: "Rejected", text: "text-red-300" },
  error: { node: "bg-red-500/15 text-red-300 ring-red-500/60", note: "Error", text: "text-red-300" },
  skipped: { node: "bg-transparent text-slate-600 ring-white/10 opacity-60", note: "Not needed", text: "text-slate-600" },
};

const lineDone = (s: StepState) => s === "done";

export function AgentPipeline({ states }: { states?: Record<string, StepState> }) {
  return (
    <ol className="grid gap-0 lg:grid-cols-7">
      {TOOLS.map(({ name, label, Icon, approval }, i) => {
        const state = states?.[name] ?? "idle";
        const look = LOOK[state];
        const last = i === TOOLS.length - 1;
        const filled = lineDone(state);
        const line = `transition-colors duration-700 motion-reduce:transition-none ${filled ? "bg-emerald-500/70" : "bg-white/10"}`;
        return (
          <li key={name} className="relative flex gap-4 pb-6 lg:flex-col lg:items-center lg:gap-0 lg:pb-0 lg:text-center">
            {/* The line to the next step: down on phones, to the right on laptops */}
            {!last && <span aria-hidden className={`absolute top-12 left-[23px] h-[calc(100%-3rem)] w-0.5 lg:hidden ${line}`} />}
            {!last && <span aria-hidden className={`absolute top-6 left-[calc(50%+1.75rem)] hidden h-0.5 w-[calc(100%-3.5rem)] lg:block ${line}`} />}

            <span className={`relative z-10 grid h-12 w-12 shrink-0 place-items-center rounded-full ring-2 transition-all duration-500 motion-reduce:transition-none ${look.node}`}>
              {(state === "running" || state === "waiting") && (
                <span aria-hidden className={`absolute inset-0 animate-ping rounded-full motion-reduce:hidden ${state === "running" ? "bg-blue-400/25" : "bg-amber-400/20"}`} />
              )}
              <Icon className="relative h-5 w-5" />
            </span>

            <div className="min-w-0 pt-1 lg:mt-3 lg:px-1 lg:pt-0">
              <p className="text-sm leading-snug font-semibold text-white">{label}</p>
              <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">{name}</p>
              <p className={`mt-1 text-xs font-medium transition-colors duration-500 motion-reduce:transition-none ${state === "idle" && approval ? "text-amber-300/90" : look.text}`}>
                {look.note || (approval ? "Needs your OK" : "Automatic")}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
