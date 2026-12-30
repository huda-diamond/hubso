// "How Hubso works": three connected layers (AI agent -> Workflow -> Governance), with the real tool names.
// A light dot travels along the lines (it stops with reduced motion).
import { LinkIcon, ShieldIcon, SparkleIcon } from "./icons";
import { Kicker } from "./kicker";

const LAYERS = [
  {
    Icon: SparkleIcon,
    kicker: "Layer 1",
    title: "AI agent",
    text: "Claude reads the contract and chooses the next step. It never decides the sale.",
    tools: ["readContract"],
    tone: "text-lime-300 bg-white/[0.04] ring-white/10",
  },
  {
    Icon: LinkIcon,
    kicker: "Layer 2",
    title: "Workflow in code",
    text: "Code searches all offices, checks the sale chain and the details, and drafts the message.",
    tools: ["searchPlot", "checkChain", "checkContract", "draftMessage"],
    tone: "text-amber-300 bg-white/[0.04] ring-white/10",
  },
  {
    Icon: ShieldIcon,
    kicker: "Layer 3",
    title: "Governance",
    text: "Nothing is sent or recorded before the notary approves. Every decision goes to the audit log. Other offices never see names or prices.",
    tools: ["sendMessage", "recordSale"],
    tone: "text-slate-200 bg-white/[0.04] ring-white/10",
  },
];

export function HowItWorks() {
  return (
    <section className="flex flex-col gap-5 pt-4" aria-labelledby="how-title">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <Kicker>The agent</Kicker>
          <h2 id="how-title" className="mt-3 text-2xl font-bold tracking-tight">
            How Hubso works
          </h2>
        </div>
        <p className="text-sm text-slate-500 sm:ml-auto">The AI chooses the next tool. Code does the checks. The notary decides.</p>
      </div>

      <div className="flex flex-col items-stretch md:flex-row">
        {LAYERS.map((l, i) => (
          <div key={l.title} className="flex flex-col md:flex-1 md:flex-row">
            <article className="flex flex-1 flex-col gap-4 rounded-xl border border-white/10 bg-[#0d0d0d] p-5">
              <div className="flex items-center gap-3">
                <span className={`grid h-10 w-10 place-items-center rounded-lg ring-1 ${l.tone}`}>
                  <l.Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-mono text-[11px] tracking-[0.2em] text-slate-500 uppercase">{l.kicker}</p>
                  <h3 className="text-lg font-semibold">{l.title}</h3>
                </div>
              </div>
              <p className="leading-relaxed text-slate-400">{l.text}</p>
              <ul className="mt-auto flex flex-wrap gap-1.5">
                {l.tools.map((t) => (
                  <li key={t} className="rounded-md bg-white/5 px-2 py-1 font-mono text-xs text-slate-300 ring-1 ring-white/10">
                    {t}
                  </li>
                ))}
              </ul>
            </article>
            {i < LAYERS.length - 1 && (
              <span aria-hidden className="relative mx-auto h-8 w-px shrink-0 bg-white/20 md:mx-0 md:h-px md:w-10 md:self-center">
                <span className="flow-dot" />
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
