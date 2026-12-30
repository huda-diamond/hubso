// The Hubso app: a sidebar, the AI workspace (home and the conversation), History and Office & privacy.
// The logic is the same as before: useChat sends the PDF to /api/check, the agent calls its tools,
// the notary approves or rejects, and the audit log comes from /api/audit. Only the screen is new.
"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, getToolName, isToolUIPart, lastAssistantMessageIsCompleteWithApprovalResponses, type UIMessage } from "ai";
import { useEffect, useState } from "react";
import { AgentComposer } from "./agent-composer";
import { TOOLS } from "./agent-pipeline";
import { AppNav, type AgentState, type View } from "./app-nav";
import { ApprovalCard, type CheckedFields } from "./approval-card";
import type { AuditRow } from "./audit-log";
import { ChainBanner, ChainBreak, ChainFacts, VerdictHero, type ChainOutput } from "./chain-banner";
import { DetailsBox, type DetailWarning } from "./details-box";
import { HistoryView } from "./history-view";
import { HomeView, type EvalSummary } from "./home-view";
import { HubsoMark } from "./hubso-mark";
import { ArrowUpIcon, ChevronIcon, DocIcon, PlusIcon } from "./icons";
import { MessageApprovalCard } from "./message-approval-card";
import { OfficeView } from "./office-view";
import { Panel } from "./panel";
import { SessionRecap, type PastCheck } from "./session-recap";
import { ToolStep, statusOf } from "./tool-step";
import { btn, monoLabel } from "./ui";

type Office = "A" | "B";

// The office and notary for the next request. The screen updates them when the notary changes them.
// The server needs them with every request, also the automatic one after Approve / Reject.
const current: { office: Office; notary: string } = { office: "B", notary: "" };
const transport = new DefaultChatTransport({ api: "/api/check", body: () => ({ ...current }) });

// The default message when the notary does not type one (the same text as before).
const DEFAULT_ASK = "Please check this contract.";

// An id and the time for a saved check (called from a click, never while drawing the screen).
function stamp() {
  return { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, time: new Date().toISOString() };
}

// The browser turns the PDF file into a data URL, so it can travel inside the message.
function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

// The newest result of one tool in this check, if it ran. The screen shows what code found, not what the model said.
function toolResult<T>(messages: UIMessage[], name: string): T | undefined {
  for (const m of [...messages].reverse()) {
    for (const p of [...m.parts].reverse()) {
      if (isToolUIPart(p) && getToolName(p) === name && p.state === "output-available") return p.output as T;
    }
  }
  return undefined;
}

export function Checker({ evalSummary }: { evalSummary: EvalSummary | null }) {
  const [office, setOffice] = useState<Office>("B");
  const [notary, setNotary] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [ask, setAsk] = useState("");
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [view, setView] = useState<View>("workspace");
  const [recapId, setRecapId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [past, setPast] = useState<PastCheck[]>([]);
  const [composerOpen, setComposerOpen] = useState(false);

  async function loadAudit(which: Office) {
    const res = await fetch(`/api/audit?office=${which}`);
    setAudit(await res.json());
  }

  const { messages, sendMessage, status, stop, error, addToolApprovalResponse, setMessages } = useChat({
    transport,
    // After Approve or Reject, send the answer to the agent by itself.
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
    onFinish: () => loadAudit(current.office),
  });

  // Show the audit log of the chosen office.
  useEffect(() => {
    let alive = true;
    fetch(`/api/audit?office=${office}`)
      .then((res) => res.json())
      .then((rows: AuditRow[]) => alive && setAudit(rows));
    return () => {
      alive = false;
    };
  }, [office]);

  const isBusy = status === "submitted" || status === "streaming";
  const started = messages.length > 0;
  const chain = toolResult<ChainOutput>(messages, "checkChain");
  const details = toolResult<{ warnings: DetailWarning[] }>(messages, "checkContract");
  const draft = toolResult<{ to?: string; text?: string }>(messages, "draftMessage");
  const contract = toolResult<{ fields: CheckedFields }>(messages, "readContract")?.fields ?? {};
  const readDone = toolResult<object>(messages, "readContract") !== undefined;
  const search = toolResult<{ askNotary?: string }>(messages, "searchPlot");

  // Every tool call of the agent, in order, the questions waiting for the notary, and the agent's words.
  const assistantParts = messages.filter((m) => m.role === "assistant").flatMap((m) => m.parts);
  const steps = assistantParts.filter(isToolUIPart);
  const pending = steps.filter((p) => p.state === "approval-requested");
  const agentText = assistantParts.flatMap((p) => (p.type === "text" && p.text.trim() !== "" ? [p.text.trim()] : []));
  const pdfName = messages[0]?.parts.find((p) => p.type === "file")?.filename;
  const firstText = messages[0]?.parts.find((p) => p.type === "text");
  const userText = firstText?.type === "text" ? firstText.text : undefined;
  const lastStep = steps[steps.length - 1];
  const lastStepLabel = lastStep ? TOOLS.find((t) => t.name === getToolName(lastStep))?.label : undefined;
  const lastStepRunning = lastStep !== undefined && (lastStep.state === "input-streaming" || lastStep.state === "input-available");

  const agent: AgentState = error ? "error" : isBusy ? "working" : pending.length > 0 ? "waiting" : started ? "done" : "idle";
  const canStart = file !== null && notary.trim() !== "" && !isBusy;
  // The check finished without a chain result because the file number is missing or unclear (from readContract / searchPlot).
  const askFile = !chain && !isBusy && readDone && (!contract.fileNo?.value || Boolean(search?.askNotary));
  // What the AI is doing right now, from the real steps (for the thinking animation).
  const thinking = steps.length === 0 ? "Reading your message and the contract…" : lastStepRunning ? `${lastStepLabel ?? "Working"}…` : "Choosing the next step…";
  const recap = past.find((c) => c.id === recapId);

  function changeOffice(o: Office) {
    current.office = o;
    setOffice(o);
  }

  function changeNotary(name: string) {
    current.notary = name;
    setNotary(name);
  }

  function go(next: View) {
    setView(next);
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  }

  async function startCheck() {
    if (!file || notary.trim() === "" || isBusy) return;
    const url = await readAsDataUrl(file);
    await sendMessage({ text: ask.trim() || DEFAULT_ASK, files: [{ type: "file", mediaType: "application/pdf", filename: file.name, url }] });
  }

  // Keep a read-only copy of the finished check for "This session" (memory only), then start fresh.
  function newCheck() {
    if (started && !isBusy) {
      const rec = steps.find((p) => getToolName(p) === "recordSale");
      const recOut = rec?.state === "output-available" ? (rec.output as { recorded?: boolean }) : undefined;
      const decision: PastCheck["decision"] = !rec
        ? "none"
        : rec.state === "output-denied" || (rec.state === "approval-responded" && !rec.approval.approved)
          ? "rejected"
          : recOut
            ? recOut.recorded
              ? "approved"
              : "blocked"
            : "none";
      const snapshot: PastCheck = {
        ...stamp(),
        office,
        notary,
        pdfName,
        userText,
        chain,
        askFile,
        seller: contract.seller?.value ?? null,
        warnings: details?.warnings ?? [],
        steps: steps.map((p) => ({ name: getToolName(p), label: TOOLS.find((t) => t.name === getToolName(p))?.label ?? getToolName(p), tone: statusOf(p).tone })),
        text: agentText,
        decision,
      };
      setPast((list) => [snapshot, ...list].slice(0, 20));
    }
    setMessages([]);
    setFile(null);
    setAsk("");
    setComposerOpen(false);
    go("workspace");
    void loadAudit(office);
  }

  const composer = (
    <AgentComposer
      open={composerOpen}
      onOpenChange={setComposerOpen}
      file={file}
      onFile={setFile}
      notary={notary}
      onNotary={changeNotary}
      message={ask}
      onMessage={setAsk}
      office={office}
      canSend={canStart}
      onSend={() => void startCheck()}
    />
  );

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-[#060606] text-slate-100">
      <AppNav
        view={view}
        onView={go}
        office={office}
        onOffice={changeOffice}
        locked={started}
        agent={agent}
        menuOpen={menuOpen}
        onMenu={setMenuOpen}
        action={
          started && isBusy ? (
            <button type="button" onClick={() => stop()} className={btn.smallGhost}>
              Stop
            </button>
          ) : (
            <button type="button" onClick={newCheck} className={btn.small}>
              <PlusIcon className="h-4 w-4" />
              New check
            </button>
          )
        }
      />

      <div>
        <div className="relative px-4 pb-16 sm:px-6 lg:px-10">
          <div aria-hidden className="dot-grid pointer-events-none absolute inset-x-0 top-0 h-[560px]" />

          <main className="relative mx-auto flex max-w-5xl flex-col gap-10 pt-6 lg:border-x lg:border-dotted lg:border-white/10 lg:px-10 lg:pt-10">
            {view === "workspace" && !started && (
              <HomeView
                composer={composer}
                office={office}
                audit={audit}
                evalSummary={evalSummary}
                past={past}
                onOpenRecap={(id) => {
                  setRecapId(id);
                  go("recap");
                }}
                onStart={() => setComposerOpen(true)}
                onSeeHistory={() => go("history")}
              />
            )}

            {view === "workspace" && started && (
              /* The conversation: your request on the right, Hubso's answer on the left. */
              <div className="mx-auto flex w-full max-w-4xl flex-col gap-8">
                <section className="animate-fade-up flex justify-end">
                  <div className="max-w-xl rounded-2xl rounded-br-md border border-white/15 bg-white/[0.07] p-4">
                    {pdfName && (
                      <p className="inline-flex max-w-full items-center gap-2 rounded-lg bg-black/30 px-3 py-2 text-sm text-white ring-1 ring-white/10">
                        <DocIcon className="h-4 w-4 shrink-0 text-slate-300" />
                        <span className="truncate">{pdfName}</span>
                      </p>
                    )}
                    <p className="mt-2 text-lg text-white">{userText ?? DEFAULT_ASK}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Office {office} · Notary: {notary}
                    </p>
                  </div>
                </section>

                <section className="animate-fade-up flex gap-3 [animation-delay:80ms] sm:gap-4" aria-label="Hubso's answer">
                  <span className="mt-0.5">
                    <HubsoMark size={36} animated={isBusy} />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-4">
                    <p className="flex flex-wrap items-center gap-2 text-sm text-slate-400">
                      <span className="font-semibold text-slate-100">Hubso</span>
                      <span>· AI agent</span>
                    </p>

                    {/* Thinking: what the AI is really doing now */}
                    {isBusy && (
                      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-blue-400/25 bg-blue-500/[0.06] px-4 py-3" role="status">
                        <span className="thinking-dots" aria-hidden>
                          <i />
                          <i />
                          <i />
                        </span>
                        <span className="shimmer-text text-base font-medium">{thinking}</span>
                        <button type="button" onClick={() => stop()} className={`${btn.smallGhost} ml-auto`}>
                          Stop
                        </button>
                      </div>
                    )}

                    {/* The tools it used: a fold-out list, open while it works. Every real tool call, in order. */}
                    {steps.length > 0 && (
                      <details open={isBusy} className="group rounded-xl border border-white/10 bg-white/[0.02]">
                        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 text-sm text-slate-300 [&::-webkit-details-marker]:hidden">
                          <ChevronIcon className="h-4 w-4 shrink-0 text-slate-500 transition group-open:rotate-90 motion-reduce:transition-none" />
                          <span>
                            {isBusy ? "Using" : "Used"} {steps.length} tool{steps.length === 1 ? "" : "s"}
                          </span>
                          <span className="ml-auto hidden max-w-[60%] truncate font-mono text-xs text-slate-500 md:inline">{steps.map((part) => getToolName(part)).join(" → ")}</span>
                        </summary>
                        <ol className="border-t border-white/10 px-4 pt-4">
                          {steps.map((part, i) => (
                            <ToolStep key={part.toolCallId} part={part} number={i + 1} last={i === steps.length - 1} />
                          ))}
                        </ol>
                      </details>
                    )}

                    {/* 1) The result: verdict, chain drawing, evidence (only values the tools returned) */}
                    {chain && (
                      <div className="animate-fade-up flex flex-col gap-4">
                        <ChainBanner result={chain} />
                        <ChainBreak result={chain} seller={contract.seller?.value ?? null} />
                        <Panel head={<h2 className="text-lg font-semibold">Evidence and missing items</h2>}>
                          <div className="grid gap-6 lg:grid-cols-2">
                            <ChainFacts result={chain} office={office} />
                            <div className="lg:border-l lg:border-white/10 lg:pl-6">
                              {details ? <DetailsBox warnings={details.warnings} /> : <p className="text-slate-500">Checking the details…</p>}
                            </div>
                          </div>
                        </Panel>
                      </div>
                    )}

                    {/* No file number (TR or File No): Hubso stops and asks. It never guesses a match. */}
                    {askFile && (
                      <div className="animate-fade-up">
                        <VerdictHero
                          tone="wait"
                          title="File number missing"
                          text="The contract has no clear file number (TR or File No). Hubso does not guess. Check the contract, add the file number, then check again."
                        />
                      </div>
                    )}

                    {/* 2) What Hubso says, in its own words */}
                    {agentText.length > 0 && (
                      <div className="animate-fade-up flex flex-col gap-3 text-lg leading-relaxed text-slate-100">
                        {agentText.map((t, i) => (
                          <p key={i} className="break-words whitespace-pre-wrap">
                            {t}
                          </p>
                        ))}
                      </div>
                    )}

                    {/* 3) Your decision */}
                    {pending.map((part) =>
                      getToolName(part) === "sendMessage" ? (
                        <MessageApprovalCard
                          key={part.toolCallId}
                          draft={draft}
                          onAnswer={(approved, reason) => part.state === "approval-requested" && addToolApprovalResponse({ id: part.approval.id, approved, reason: reason.trim() || undefined })}
                        />
                      ) : (
                        <ApprovalCard
                          key={part.toolCallId}
                          contract={contract}
                          chain={chain}
                          details={details?.warnings ?? []}
                          onAnswer={(approved, reason) => part.state === "approval-requested" && addToolApprovalResponse({ id: part.approval.id, approved, reason: reason.trim() || undefined })}
                        />
                      ),
                    )}

                    {error && (
                      <section role="alert" className="rounded-xl bg-red-500/15 p-5 ring-1 ring-red-500/30">
                        <p className="text-lg font-semibold text-red-300">Hubso could not finish the check.</p>
                        <p className="mt-2 font-mono text-sm whitespace-pre-wrap text-red-200/80">{error.message}</p>
                      </section>
                    )}
                  </div>
                </section>

                {/* When the check is finished: a bar at the bottom to start the next one */}
                {(agent === "done" || agent === "error") && (
                  <div className="animate-fade-up sticky bottom-4 z-20">
                    <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-[#0d0d0d]/85 p-2 pl-5 shadow-[0_24px_80px_-24px_rgba(37,99,235,0.65)] backdrop-blur-xl">
                      <HubsoMark size={26} />
                      <p className="text-sm text-slate-300">Check another contract?</p>
                      <button type="button" onClick={newCheck} className={`${btn.primary} ml-auto`}>
                        New check
                        <ArrowUpIcon className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {view === "history" && <HistoryView office={office} rows={audit} query={query} onQuery={setQuery} />}

            {view === "office" && <OfficeView office={office} onOffice={changeOffice} locked={started} notary={notary} onNotary={changeNotary} />}

            {view === "recap" && recap && <SessionRecap check={recap} onBack={() => go("workspace")} />}

            <footer className={`mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-dotted border-white/15 pt-6 ${monoLabel}`}>
              <span className="inline-flex items-center gap-2 normal-case tracking-normal">
                <HubsoMark size={18} /> <span className="font-sans text-sm text-slate-400">Hubso AI</span>
              </span>
              <span>Hargeisa / Somaliland</span>
              <span className="h-3 border-l border-white/15" aria-hidden />
              <span>Fictional test data</span>
              <span className="sm:ml-auto">Hubso does not prove ownership</span>
            </footer>
          </main>
        </div>
      </div>
    </div>
  );
}
