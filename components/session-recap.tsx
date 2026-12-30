// An earlier check from this session, read-only. Every value was saved from the real check when the notary
// started a new one (it lives in memory only and is gone after a page reload). Nothing here is made up.
import { ChainBanner, ChainBreak, VerdictHero, type ChainOutput } from "./chain-banner";
import { DetailsBox, type DetailWarning } from "./details-box";
import { HubsoMark } from "./hubso-mark";
import { DocIcon } from "./icons";
import { StatusPill, type Tone } from "./status-pill";
import { btn, monoLabel } from "./ui";

export type PastCheck = {
  id: string;
  time: string;
  office: string;
  notary: string;
  pdfName?: string;
  userText?: string;
  chain?: ChainOutput;
  askFile: boolean;
  seller: string | null;
  warnings: DetailWarning[];
  steps: { name: string; label: string; tone: Tone }[];
  text: string[];
  decision: "approved" | "rejected" | "blocked" | "none";
};

const DECISION: Record<PastCheck["decision"], { label: string; tone: Tone }> = {
  approved: { label: "Sale recorded", tone: "ok" },
  rejected: { label: "Sale rejected", tone: "warn" },
  blocked: { label: "Blocked by code", tone: "warn" },
  none: { label: "No decision", tone: "info" },
};

export function SessionRecap({ check, onBack }: { check: PastCheck; onBack: () => void }) {
  const decision = DECISION[check.decision];
  return (
    <div className="animate-fade-up mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <p className={monoLabel}>Earlier check · this session · read-only</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{check.pdfName ?? "Contract"}</h1>
        </div>
        <button type="button" onClick={onBack} className={`${btn.secondary} ml-auto`}>
          Back to workspace
        </button>
      </div>

      <section className="flex justify-end">
        <div className="max-w-xl rounded-2xl rounded-br-md border border-white/15 bg-white/[0.07] p-4">
          {check.pdfName && (
            <p className="inline-flex max-w-full items-center gap-2 rounded-lg bg-black/30 px-3 py-2 text-sm text-white ring-1 ring-white/10">
              <DocIcon className="h-4 w-4 shrink-0 text-slate-300" />
              <span className="truncate">{check.pdfName}</span>
            </p>
          )}
          <p className="mt-2 text-lg text-white">{check.userText ?? "Please check this contract."}</p>
          <p className="mt-1 text-xs text-slate-400">
            Office {check.office} · Notary: {check.notary} · {new Date(check.time).toLocaleTimeString("en-GB", { timeStyle: "short" })}
          </p>
        </div>
      </section>

      <section className="flex gap-3 sm:gap-4">
        <span className="mt-1">
          <HubsoMark size={36} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <p className="flex flex-wrap items-center gap-2 text-sm text-slate-400">
            <span className="font-semibold text-slate-100">Hubso</span>· AI agent · used {check.steps.length} tool{check.steps.length === 1 ? "" : "s"}
            <StatusPill tone={decision.tone}>{decision.label}</StatusPill>
          </p>
          <ol className="flex flex-wrap gap-2">
            {check.steps.map((s, i) => (
              <li key={i} className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-1.5 text-sm">
                <span className="font-mono text-xs text-slate-500">{i + 1}</span>
                <span className="text-slate-200">{s.label}</span>
                <StatusPill tone={s.tone}>{s.name}</StatusPill>
              </li>
            ))}
          </ol>
          {check.chain && <ChainBanner result={check.chain} />}
          {check.chain && <ChainBreak result={check.chain} seller={check.seller} />}
          {check.askFile && (
            <VerdictHero tone="wait" title="File number missing" text="The contract had no clear file number (TR or File No). Hubso did not guess." />
          )}
          {check.chain && (
            <div className="rounded-xl border border-white/10 bg-[#0d0d0d] p-5">
              <DetailsBox warnings={check.warnings} />
            </div>
          )}
          {check.text.length > 0 && (
            <div className="flex flex-col gap-3 text-lg leading-relaxed text-slate-100">
              {check.text.map((t, i) => (
                <p key={i} className="break-words whitespace-pre-wrap">
                  {t}
                </p>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
