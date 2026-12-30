// The floating menu at the top (Cassivelle style): the logo, the pages, the office, the agent's status
// and a white "New check" pill. On phones the pages open in a small menu under the bar.
"use client";

import { useEffect } from "react";
import { HubsoMark } from "./hubso-mark";
import { CloseIcon, MenuIcon } from "./icons";

export type View = "workspace" | "history" | "office" | "recap";
export type AgentState = "idle" | "working" | "waiting" | "done" | "error";
type Office = "A" | "B";

export const AGENT: Record<AgentState, { label: string; short: string; dot: string }> = {
  idle: { label: "Ready", short: "Ready", dot: "bg-lime-300" },
  working: { label: "Working…", short: "Working", dot: "bg-blue-400 animate-pulse motion-reduce:animate-none" },
  waiting: { label: "Waiting for your decision", short: "Your decision", dot: "bg-amber-400" },
  done: { label: "Check finished", short: "Finished", dot: "bg-emerald-400" },
  error: { label: "Error", short: "Error", dot: "bg-red-500" },
};

const PAGES: { view: View; label: string }[] = [
  { view: "workspace", label: "Workspace" },
  { view: "history", label: "History" },
  { view: "office", label: "Office & privacy" },
];

export function AppNav({
  view,
  onView,
  office,
  onOffice,
  locked,
  agent,
  action,
  menuOpen,
  onMenu,
}: {
  view: View;
  onView: (view: View) => void;
  office: Office;
  onOffice: (office: Office) => void;
  locked: boolean;
  agent: AgentState;
  action: React.ReactNode;
  menuOpen: boolean;
  onMenu: (open: boolean) => void;
}) {
  // Escape closes the phone menu.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onMenu(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, onMenu]);

  const officeSwitch = (
    <fieldset
      disabled={locked}
      className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] py-1 pr-1 pl-3"
      title={locked ? "Start a new check to switch office" : "Demo: choosing the office is not a real login"}
    >
      <legend className="sr-only">Office (demo, not a real login)</legend>
      <span className="text-xs text-slate-400" aria-hidden>
        Office
      </span>
      {(["A", "B"] as const).map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onOffice(o)}
          aria-pressed={office === o}
          aria-label={`Office ${o}`}
          className={`grid h-7 w-7 place-items-center rounded-full text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed ${
            office === o ? "bg-white text-black" : "text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-40 disabled:hover:bg-transparent"
          }`}
        >
          {o}
        </button>
      ))}
      <span className="ml-0.5 rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">Demo</span>
    </fieldset>
  );

  return (
    <div className="sticky top-3 z-40 px-3 sm:px-6">
      <header className="relative mx-auto flex max-w-6xl items-center gap-2 rounded-full border border-white/10 bg-[#0a0a0a]/85 p-1.5 shadow-2xl shadow-black/60 backdrop-blur-md">
        <button type="button" onClick={() => onView("workspace")} className="flex items-center gap-2.5 rounded-full py-1 pr-3 pl-1 focus-visible:outline-2 focus-visible:outline-white" aria-label="Hubso AI, workspace">
          <HubsoMark size={34} animated={agent === "working"} />
          <span className="text-base font-semibold">
            Hubso <span className="text-slate-500">AI</span>
          </span>
        </button>

        <span aria-hidden className="hidden h-8 border-l border-dotted border-white/20 md:block" />

        {/* The pages, separated by dots */}
        <nav aria-label="Pages" className="hidden flex-1 items-center justify-center gap-1 md:flex">
          {PAGES.map((p, i) => {
            const active = view === p.view || (p.view === "workspace" && view === "recap");
            return (
              <span key={p.view} className="flex items-center gap-1">
                {i > 0 && <span aria-hidden className="h-1 w-1 rounded-full bg-white/25" />}
                <button
                  type="button"
                  onClick={() => onView(p.view)}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-3 py-1.5 text-sm transition focus-visible:outline-2 focus-visible:outline-white ${active ? "text-white" : "text-slate-400 hover:text-white"}`}
                >
                  {p.label}
                </button>
              </span>
            );
          })}
        </nav>

        <span aria-hidden className="hidden h-8 border-l border-dotted border-white/20 md:block" />

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <span className="hidden lg:block">{officeSwitch}</span>
          <span className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-200 sm:inline-flex" role="status" title={AGENT[agent].label}>
            <span className={`h-2 w-2 rounded-full ${AGENT[agent].dot}`} aria-hidden />
            {AGENT[agent].short}
          </span>
          <span className={`h-2 w-2 rounded-full sm:hidden ${AGENT[agent].dot}`} title={AGENT[agent].label} aria-hidden />
          {action}
          <button
            type="button"
            onClick={() => onMenu(!menuOpen)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-slate-200 md:hidden"
          >
            {menuOpen ? <CloseIcon className="h-4 w-4" /> : <MenuIcon className="h-4 w-4" />}
          </button>
        </div>

        {/* Phone menu */}
        {menuOpen && (
          <div className="animate-fade-up absolute inset-x-0 top-full mt-2 rounded-2xl border border-white/10 bg-[#0a0a0a]/95 p-3 shadow-2xl backdrop-blur-md md:hidden">
            <nav aria-label="Pages" className="flex flex-col">
              {PAGES.map((p) => (
                <button
                  key={p.view}
                  type="button"
                  onClick={() => onView(p.view)}
                  className={`rounded-xl px-3 py-3 text-left text-base ${view === p.view ? "bg-white/[0.07] text-white" : "text-slate-300"}`}
                >
                  {p.label}
                </button>
              ))}
            </nav>
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-dotted border-white/15 px-1 pt-3">
              {officeSwitch}
              <span className="flex items-center gap-2 text-xs text-slate-300">
                <span className={`h-2 w-2 rounded-full ${AGENT[agent].dot}`} aria-hidden />
                {AGENT[agent].label}
              </span>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}
