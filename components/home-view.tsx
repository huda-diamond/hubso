// The home page of the workspace (Cassivelle style): a night sky with shining stars, a big headline with one
// word in a white box, the AI input box, suggested prompts, what Hubso checks, this session's checks,
// what Hubso does, the real test results and this office's overview.
import { AuditLog, type AuditRow } from "./audit-log";
import { chainTone } from "./chain-banner";
import { HowItWorks } from "./how-it-works";
import { CheckIcon, ClockIcon, DocIcon, LinkIcon, ListCheckIcon, LockIcon, SearchIcon, ShieldIcon, SparkleIcon } from "./icons";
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

      {/* The real test results (test-data/eval-real-model.json). Every number and badge is computed from that file. */}
      {evalSummary && <TestResults r={evalSummary} />}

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

// The real test results card: a soft glow, the facts as chips, and three numbers with an icon,
// a "100%" badge and a bar only when the file says so.
function TestResults({ r }: { r: EvalSummary }) {
  const caughtPct = r.total > 0 ? Math.round((r.caught / r.total) * 100) : 0;
  const rightPct = r.contracts > 0 ? Math.round((r.verdictsRight / r.contracts) * 100) : 0;
  const stats = [
    {
      Icon: SearchIcon,
      label: "Problems caught",
      value: `${r.caught}/${r.total}`,
      pct: caughtPct,
      good: r.caught === r.total,
      note: r.caught === r.total ? "Every problem in the answer key was found." : `${r.total - r.caught} problem(s) in the answer key were missed.`,
    },
    {
      Icon: ShieldIcon,
      label: "False alarms",
      value: String(r.falseAlarms),
      pct: null,
      good: r.falseAlarms === 0,
      note: r.falseAlarms === 0 ? "No warning about something that was fine." : `${r.falseAlarms} warning(s) the answer key did not expect.`,
    },
    {
      Icon: ListCheckIcon,
      label: "Right decisions",
      value: `${r.verdictsRight}/${r.contracts}`,
      pct: rightPct,
      good: r.verdictsRight === r.contracts,
      note: "Pass, warning or ask the notary, as in the answer key.",
    },
  ];
  const chips = [
    { Icon: SparkleIcon, text: prettyModel(r.model), tone: "text-lime-300" },
    { Icon: ClockIcon, text: new Date(r.date).toLocaleDateString("en-GB", { dateStyle: "medium" }), tone: "text-slate-400" },
    { Icon: CheckIcon, text: "Answer key never changed", tone: "text-emerald-300" },
  ];

  return (
    <section aria-labelledby="results-title" className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d0d]">
      <div aria-hidden className="pointer-events-none absolute -top-28 -right-20 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-36 -left-24 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />

      <div className="relative flex flex-wrap items-end gap-5 p-6 md:p-8">
        <div className="min-w-0">
          <Kicker color="amber">Real test results</Kicker>
          <h2 id="results-title" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Tested on {r.contracts} fictional contracts
          </h2>
          <p className="mt-2 max-w-xl text-slate-400">The real AI read every contract. The code checked its answers against a fixed answer key.</p>
        </div>
        <ul className="flex flex-wrap gap-2 md:ml-auto">
          {chips.map(({ Icon, text, tone }) => (
            <li key={text} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-sm text-slate-200">
              <Icon className={`h-4 w-4 ${tone}`} />
              {text}
            </li>
          ))}
        </ul>
      </div>

      <dl className="relative grid gap-px border-t border-white/10 bg-white/[0.06] sm:grid-cols-3">
        {stats.map(({ Icon, label, value, pct, good, note }) => (
          <div key={label} className="flex flex-col bg-[#0d0d0d] p-6 md:p-8">
            <div className="flex items-center gap-3">
              <span className={`grid h-10 w-10 place-items-center rounded-lg ring-1 ${good ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30" : "bg-amber-500/10 text-amber-300 ring-amber-500/30"}`}>
                <Icon className="h-5 w-5" />
              </span>
              <dt className="font-mono text-xs tracking-[0.2em] text-slate-400 uppercase">{label}</dt>
            </div>
            <dd className="mt-5 flex items-end gap-3">
              <span className="bg-gradient-to-b from-white to-slate-400 bg-clip-text text-6xl leading-none font-bold tracking-tight text-transparent tabular-nums">{value}</span>
              {good && (
                <span className="mb-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/30">{pct === null ? "None" : `${pct}%`}</span>
              )}
            </dd>
            {pct !== null && (
              <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]" aria-hidden>
                <div className={`h-full rounded-full ${good ? "bg-gradient-to-r from-emerald-500 to-lime-300" : "bg-amber-400"}`} style={{ width: `${pct}%` }} />
              </div>
            )}
            <dd className={`text-sm leading-relaxed text-slate-400 ${pct === null ? "mt-5" : "mt-3"}`}>{note}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
