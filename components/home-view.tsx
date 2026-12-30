// The home page of the workspace (Cassivelle style): a night sky with shining stars, a big headline with one
// word in a white box, the AI input box, suggested prompts, what Hubso checks, this session's checks,
// what Hubso does, the real test results and this office's overview.
import { AuditLog, type AuditRow } from "./audit-log";
import { chainTone } from "./chain-banner";
import { HowItWorks } from "./how-it-works";
import { DocIcon, LinkIcon, ListCheckIcon, LockIcon, SearchIcon, SparkleIcon } from "./icons";
import { Kicker } from "./kicker";
import type { PastCheck } from "./session-recap";
import { StatCards } from "./stat-cards";
import { StarSky } from "./star-sky";
import type { Tone } from "./status-pill";
import { btn } from "./ui";

export type EvalSummary = { caught: number; total: number; falseAlarms: number; verdictsRight: number; contracts: number; model: string; date: string };

// What Hubso really checks (each one is a tool in agent/tools/).
const CHECKS = [
  { Icon: SearchIcon, title: "TR / File No", note: "Searched in all offices" },
  { Icon: LinkIcon, title: "The sale chain", note: "Checked in code" },
  { Icon: ListCheckIcon, title: "Contract details", note: "Boundaries, witnesses, tax, price" },
  { Icon: LockIcon, title: "Privacy", note: "No names or prices shared" },
];

const DOT: Record<Tone, string> = { ok: "bg-emerald-400", warn: "bg-red-500", wait: "bg-amber-400", run: "bg-blue-400", info: "bg-slate-500" };

// "claude-haiku-5-5" -> "Claude Haiku 5.5" (only the display changes, not the data).
function prettyModel(id: string) {
  const words: string[] = [];
  const numbers: string[] = [];
  for (const part of id.split("-")) (/^\d+$/.test(part) ? numbers : words).push(part);
  return [...words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)), numbers.join(".")].filter(Boolean).join(" ");
}

export function HomeView({
  composer,
  office,
  audit,
  evalSummary,
  past,
  onStart,
  onSeeHistory,
  onOpenRecap,
}: {
  composer: React.ReactNode;
  office: string;
  audit: AuditRow[];
  evalSummary: EvalSummary | null;
  past: PastCheck[];
  onStart: () => void;
  onSeeHistory: () => void;
  onOpenRecap: (id: string) => void;
}) {
  return (
    <>
      {/* A night sky with shining stars behind the hero (drawn in code) */}
      <StarSky />

      <section className="animate-fade-up relative flex flex-col items-center pt-12 text-center">
        <p className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-black/40 px-3 py-1 text-sm text-slate-200 backdrop-blur">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-lime-300" aria-hidden />
          <span className="whitespace-nowrap">Agent Week 01</span>
          <span className="hidden h-3 border-l border-white/20 sm:block" aria-hidden />
          <span className="hidden text-slate-400 sm:inline">Ardaykaab Academy, Hargeisa</span>
        </p>
        <h1 className="mt-7 text-5xl leading-[1.05] font-bold tracking-tight text-balance text-white sm:text-6xl lg:text-7xl">
          Check the land
          <br />
          before you <span className="rounded-md bg-white px-2.5 text-black">sign</span>.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-300">
          Hubso is an <span className="font-semibold text-white">AI agent for notaries</span>. It reads the contract, searches the records of all offices and checks the sale chain. The notary decides.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onStart} className={btn.primary}>
            Start a check
          </button>
          <a href="#how" className={btn.secondary}>
            <SparkleIcon className="h-4 w-4" />
            How it works
          </a>
        </div>
      </section>

      <div className="animate-fade-up relative [animation-delay:120ms]">{composer}</div>

      {/* What Hubso checks (each item is a real tool) */}
      <section className="relative flex flex-col items-center gap-5 pt-2" aria-labelledby="checks-title">
        <p id="checks-title" className="text-sm text-slate-400">
          What Hubso checks before anyone signs
        </p>
        <ul className="grid w-full max-w-4xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CHECKS.map(({ Icon, title, note }) => (
            <li key={title} className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-200">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-left">
                <span className="block text-sm font-semibold text-white">{title}</span>
                <span className="block text-xs text-slate-500">{note}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* This session's earlier checks (memory only) */}
      {past.length > 0 && (
        <section className="relative flex flex-col gap-3" aria-labelledby="session-title">
          <Kicker color="slate">This session</Kicker>
          <h2 id="session-title" className="sr-only">
            Checks in this session
          </h2>
          <ul className="divide-y divide-dotted divide-white/15 overflow-hidden rounded-xl border border-white/10 bg-[#0d0d0d]">
            {past.map((c) => {
              const tone: Tone = c.chain ? chainTone(c.chain) : c.askFile ? "wait" : "info";
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => onOpenRecap(c.id)} className="flex w-full items-center gap-3 px-5 py-3.5 text-left transition hover:bg-white/[0.03]">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[tone]}`} aria-hidden />
                    <DocIcon className="h-4 w-4 shrink-0 text-slate-500" />
                    <span className="truncate text-sm text-white">{c.pdfName ?? "Contract"}</span>
                    <span className="ml-auto shrink-0 font-mono text-xs text-slate-500">{new Date(c.time).toLocaleTimeString("en-GB", { timeStyle: "short" })}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* What Hubso does (two columns, Cassivelle style) */}
      <section id="how" className="relative grid scroll-mt-28 gap-8 border-t border-dotted border-white/15 pt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <Kicker>What Hubso does</Kicker>
          <h2 className="mt-4 text-4xl leading-tight font-bold tracking-tight text-white sm:text-5xl">
            Built to stop
            <br />a double sale.
          </h2>
        </div>
        <div className="flex flex-col gap-5 text-lg leading-relaxed text-slate-300">
          <p className="text-white">The same plot can be sold twice through two notary offices that cannot see each other&apos;s records. Hubso warns the notary before signing, not after a dispute.</p>
          <p>
            For another office&apos;s record, Hubso only learns that a record exists, which office holds it, and whether the chain connects. Names and prices stay private. A broken chain means proof is missing, never fraud: inheritance, a gift or a sale at another office can break it.
          </p>
        </div>
      </section>

      <HowItWorks />

      {/* The real test results (test-data/eval-real-model.json), in a card with dotted dividers */}
      {evalSummary && (
        <section aria-labelledby="results-title" className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d0d]">
          <div className="flex flex-wrap items-end gap-3 p-6 md:p-8">
            <div>
              <Kicker color="amber">Real test results</Kicker>
              <h2 id="results-title" className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                Tested on {evalSummary.contracts} fictional contracts
              </h2>
            </div>
            <p className="text-sm text-slate-500 md:ml-auto">
              Real AI model ({prettyModel(evalSummary.model)}) · {new Date(evalSummary.date).toLocaleDateString("en-GB", { dateStyle: "medium" })} · the answer key was never changed
            </p>
          </div>
          <dl className="grid border-t border-dotted border-white/15 sm:grid-cols-3">
            {[
              { value: `${evalSummary.caught}/${evalSummary.total}`, label: "Problems caught" },
              { value: String(evalSummary.falseAlarms), label: "False alarms" },
              { value: `${evalSummary.verdictsRight}/${evalSummary.contracts}`, label: "Right decisions" },
            ].map((s, i) => (
              <div key={s.label} className={`p-6 md:p-8 ${i > 0 ? "border-t border-dotted border-white/15 sm:border-t-0 sm:border-l" : ""}`}>
                <dt className="font-mono text-xs tracking-[0.2em] text-slate-500 uppercase">{s.label}</dt>
                <dd className="mt-2 text-5xl font-bold text-white tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* This office's overview */}
      <section className="relative flex flex-col gap-4" aria-labelledby="overview-title">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <Kicker color="slate">Office {office}</Kicker>
            <h2 id="overview-title" className="mt-3 text-2xl font-bold tracking-tight">
              Overview
            </h2>
          </div>
          <button type="button" onClick={onSeeHistory} className="ml-auto text-sm text-slate-300 underline-offset-4 transition hover:text-white hover:underline">
            See all history →
          </button>
        </div>
        <StatCards rows={audit} />
        <AuditLog office={office} rows={audit.slice(0, 4)} title="Recent decisions" />
      </section>
    </>
  );
}
