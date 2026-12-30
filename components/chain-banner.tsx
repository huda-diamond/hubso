// The result of the chain check, found in code, and why. Labels are in northern Somali.
// Colours: green = the chain connects (NOT "ownership verified"), red = broken, amber = proof needed or not sure, grey = no record.
// ChainBanner = the coloured box. ChainBreak = the drawing of where the chain breaks. ChainFacts = the small facts.
import { AlertIcon, CheckIcon, InfoIcon, LockIcon } from "./icons";
import { StatusPill, type Tone } from "./status-pill";

export type ChainOutput = {
  chain?: "connected" | "broken" | "unclear" | "no-record";
  proofNeeded?: boolean;
  acquisition?: string | null;
  file?: string;
  newestRecordOffice?: string;
  message?: string;
  askNotary?: string;
};

// One colour per meaning. Proof needed or not sure = amber, even when the chain is also broken.
export function chainTone(r: ChainOutput): Tone {
  if (r.proofNeeded || r.chain === "unclear") return "wait";
  if (r.chain === "broken") return "warn";
  if (r.chain === "connected") return "ok";
  return "info";
}

const TITLES = {
  connected: "Chain connected",
  broken: "Chain broken",
  unclear: "Not sure: check the names",
  "no-record": "No record found",
};

export const CHAIN_PILLS: Record<string, { tone: Tone; label: string }> = {
  connected: { tone: "ok", label: "Chain connected" },
  broken: { tone: "warn", label: "Chain broken" },
  unclear: { tone: "wait", label: "Not sure" },
  "no-record": { tone: "info", label: "No record" },
};

// How the seller says they got the plot (from checkChain), in Somali.
export const ACQUISITION_SO: Record<string, string> = { bought: "bought", inherited: "inherited", other: "another way" };

const LOOKS: Record<Tone, { box: string; line: string; title: string; icon: React.ReactNode }> = {
  ok: { box: "border-emerald-500/40 bg-emerald-500/[0.05]", line: "border-emerald-500/25", title: "text-emerald-300", icon: <CheckIcon className="h-6 w-6 shrink-0 text-emerald-400" /> },
  warn: { box: "border-red-500/50 bg-red-500/[0.06]", line: "border-red-500/30", title: "text-red-300", icon: <AlertIcon className="h-6 w-6 shrink-0 text-red-400" /> },
  wait: { box: "border-amber-400/50 bg-amber-500/[0.06]", line: "border-amber-400/30", title: "text-amber-300", icon: <AlertIcon className="h-6 w-6 shrink-0 text-amber-400" /> },
  info: { box: "border-white/15 bg-white/[0.02]", line: "border-white/10", title: "text-white", icon: <InfoIcon className="h-6 w-6 shrink-0 text-slate-400" /> },
  run: { box: "border-white/15 bg-white/[0.02]", line: "border-white/10", title: "text-white", icon: <InfoIcon className="h-6 w-6 shrink-0 text-slate-400" /> },
};

// The big verdict at the top of the result: flat navy, a thin top line and an icon in the colour of its meaning.
const HERO: Record<Tone, { glow: string; ring: string; iconBox: string; kicker: string }> = {
  ok: { glow: "border-t-emerald-400", ring: "border-emerald-500/40", iconBox: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/40", kicker: "text-emerald-300/80" },
  warn: { glow: "border-t-red-500", ring: "border-red-500/45", iconBox: "bg-red-500/15 text-red-300 ring-red-500/40", kicker: "text-red-300/80" },
  wait: { glow: "border-t-amber-400", ring: "border-amber-400/45", iconBox: "bg-amber-500/15 text-amber-300 ring-amber-500/40", kicker: "text-amber-300/80" },
  info: { glow: "border-t-slate-500", ring: "border-white/15", iconBox: "bg-white/5 text-slate-300 ring-white/15", kicker: "text-slate-400" },
  run: { glow: "border-t-slate-500", ring: "border-white/15", iconBox: "bg-white/5 text-slate-300 ring-white/15", kicker: "text-slate-400" },
};

export function VerdictHero({ tone, title, text, file }: { tone: Tone; title: string; text?: string; file?: string }) {
  const h = HERO[tone];
  const Icon = tone === "ok" ? CheckIcon : tone === "info" || tone === "run" ? InfoIcon : AlertIcon;
  return (
    <section
      role={tone === "warn" || tone === "wait" ? "alert" : "status"}
      className={`relative overflow-hidden rounded-lg border border-t-2 bg-[#0d0d0d] p-6 sm:p-8 ${h.ring} ${h.glow}`}
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <span className={`grid h-16 w-16 shrink-0 place-items-center rounded-lg ring-1 sm:h-20 sm:w-20 ${h.iconBox}`}>
          <Icon className="h-9 w-9 sm:h-11 sm:w-11" />
        </span>
        <div className="min-w-0">
          <p className={`font-mono text-xs font-medium tracking-[0.2em] uppercase ${h.kicker}`}>Check result{file ? ` · ${file}` : ""}</p>
          <h2 className={`mt-2 text-3xl leading-tight font-bold tracking-tight text-balance sm:text-5xl ${LOOKS[tone].title}`}>{title}</h2>
        </div>
      </div>
      {text && <p className="mt-5 max-w-4xl text-lg leading-relaxed text-slate-200 sm:text-xl">{text}</p>}
      <p className="mt-4 text-sm text-slate-500">Hubso does not prove ownership. You decide.</p>
    </section>
  );
}

export function ChainBanner({ result }: { result: ChainOutput }) {
  const chain = result.chain ?? "unclear";
  const title = result.proofNeeded ? "Proof needed" : TITLES[chain];
  return <VerdictHero tone={chainTone(result)} title={title} text={result.message || result.askNotary} file={result.file} />;
}

// Connected: newest record office -> check -> today's seller. Broken or proof needed: the same with an X.
// Only values the tools returned: the office letter and file (checkChain) and the seller (readContract). Never another office's names or prices.
export function ChainBreak({ result, seller }: { result: ChainOutput; seller: string | null }) {
  const connected = result.chain === "connected" && !result.proofNeeded;
  if (!(connected || result.chain === "broken" || result.proofNeeded) || !result.newestRecordOffice) return null;
  const amber = chainTone(result) === "wait";
  const c = connected
    ? { line: "border-emerald-500/70", x: "border-emerald-500 bg-emerald-500/15 text-emerald-300", text: "text-emerald-300" }
    : amber
    ? { line: "border-amber-400/70", x: "border-amber-400 bg-amber-500/15 text-amber-300", text: "text-amber-300" }
    : { line: "border-red-500/70", x: "border-red-500 bg-red-500/15 text-red-300", text: "text-red-300" };
  const claim = result.acquisition ? ACQUISITION_SO[result.acquisition] ?? result.acquisition : null;

  return (
    <figure className="grid items-center gap-4 rounded-xl border border-white/10 bg-[#060606]/40 p-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
        <p className="text-sm text-slate-500">Newest record</p>
        <p className="mt-1 text-xl font-semibold text-white">Office {result.newestRecordOffice}</p>
        {result.file && <p className="mt-0.5 font-mono text-base text-slate-300">{result.file}</p>}
        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
          <LockIcon className="h-3.5 w-3.5" /> Names and prices are hidden
        </p>
      </div>

      <div className="flex flex-col items-center gap-2 px-2">
        <div className="flex items-center gap-2">
          <span className={`w-8 border-t-2 border-dashed ${c.line}`} aria-hidden />
          <span className={`grid h-10 w-10 place-items-center rounded-full border-2 text-xl font-bold ${c.x}`} aria-hidden>
            {connected ? "✓" : "✕"}
          </span>
          <span className={`w-8 border-t-2 border-dashed ${c.line}`} aria-hidden />
        </div>
        <figcaption className={`max-w-40 text-center text-sm font-semibold ${c.text}`}>{connected ? "Chain connected" : <>The chain breaks here</>}</figcaption>
      </div>

      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
        <p className="text-sm text-slate-500">Today&apos;s seller (this contract)</p>
        <p className="mt-1 text-xl font-semibold break-words text-white">{seller ?? "Not found"}</p>
        {claim && <p className={`mt-2 text-sm font-medium ${c.text}`}>Seller says: {claim}</p>}
      </div>
    </figure>
  );
}

export function ChainFacts({ result, office }: { result: ChainOutput; office: string }) {
  const chain = result.chain ?? "unclear";
  const facts = [
    { label: "Your office", value: `Office ${office}` },
    { label: "File", value: <span className="font-mono">{result.file ?? "-"}</span> },
    { label: "Newest record", value: result.newestRecordOffice ? `Office ${result.newestRecordOffice}` : "None found" },
    {
      label: "Chain",
      value: (
        <span className="flex flex-wrap gap-2">
          <StatusPill tone={CHAIN_PILLS[chain].tone}>{CHAIN_PILLS[chain].label}</StatusPill>
          {result.proofNeeded && <StatusPill tone="wait">Proof needed</StatusPill>}
        </span>
      ),
    },
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
      {facts.map((f) => (
        <div key={f.label} className="min-w-0">
          <dt className="text-sm text-slate-500">{f.label}</dt>
          <dd className="mt-1.5 text-lg font-medium text-white">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}
