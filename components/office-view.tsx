// Office & privacy: the honest settings page. There are no accounts or logins in this demo,
// so this page shows only real settings (office, notary name) and the rules Hubso follows.
import { CheckIcon, LockIcon, ShieldIcon, SparkleIcon } from "./icons";
import { Panel } from "./panel";
import { Kicker } from "./kicker";
import { field, monoLabel } from "./ui";

type Office = "A" | "B";

function Rows({ items, Icon, tone }: { items: string[]; Icon: (p: { className?: string }) => React.ReactNode; tone: string }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((t) => (
        <li key={t} className="flex gap-3 text-base leading-relaxed text-slate-200">
          <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${tone}`} />
          {t}
        </li>
      ))}
    </ul>
  );
}

export function OfficeView({
  office,
  onOffice,
  locked,
  notary,
  onNotary,
}: {
  office: Office;
  onOffice: (office: Office) => void;
  locked: boolean;
  notary: string;
  onNotary: (name: string) => void;
}) {
  return (
    <div className="animate-fade-up flex flex-col gap-6">
      <header>
        <Kicker>Settings</Kicker>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Office &amp; privacy</h1>
        <p className="mt-2 max-w-2xl text-slate-400">How this demo is set up and what Hubso shares. There are no user accounts in this demo.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel head={<h2 className="text-lg font-semibold">Your office</h2>}>
          <fieldset disabled={locked} className="flex w-fit items-center gap-1 rounded-lg bg-white/5 p-1">
            <legend className="sr-only">Office</legend>
            {(["A", "B"] as const).map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => onOffice(o)}
                aria-pressed={office === o}
                className={`rounded-md px-4 py-2 font-mono text-sm transition disabled:cursor-not-allowed ${
                  office === o ? "bg-white/10 text-white ring-1 ring-white/20" : "text-slate-400 hover:text-white disabled:opacity-40"
                }`}
              >
                Office {o}
              </button>
            ))}
          </fieldset>
          <p className="mt-3 text-sm text-slate-400">
            {locked ? "A check is open. Start a new check to switch office." : "Demo: choosing the office is not a real login."}
          </p>
        </Panel>

        <Panel head={<h2 className="text-lg font-semibold">Notary</h2>}>
          <label className="block">
            <span className={monoLabel}>Notary name</span>
            <input className={`${field} mt-2`} value={notary} onChange={(e) => onNotary(e.target.value)} placeholder="Example: Test Notary" />
          </label>
          <p className="mt-3 text-sm text-slate-400">Your name is saved with every decision in the audit log.</p>
        </Panel>
      </div>

      <Panel head={<h2 className="text-lg font-semibold">Privacy</h2>}>
        <Rows
          Icon={LockIcon}
          tone="text-lime-300"
          items={[
            "For another office's record, Hubso only learns that a record exists, which office holds it, and whether the chain connects.",
            "Names and prices from other offices never reach the AI or this screen. This rule is enforced in code.",
            "Messages to other offices contain no names or prices, and are only sent after you approve. Sending is simulated in this demo.",
          ]}
        />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel head={<h2 className="text-lg font-semibold">What Hubso does not do</h2>}>
          <Rows
            Icon={ShieldIcon}
            tone="text-amber-300"
            items={["It does not prove ownership.", "It never approves or records a sale by itself: the notary decides.", "It only sees the offices that take part."]}
          />
        </Panel>
        <Panel head={<h2 className="text-lg font-semibold">About this demo</h2>}>
          <Rows
            Icon={CheckIcon}
            tone="text-emerald-300"
            items={[
              "AI: Claude (Anthropic) reads the contract and chooses the next step.",
              "Checks: the chain check, the detail checks and the privacy rule run in code.",
              "Data: fictional test records in JSON files on this laptop.",
            ]}
          />
        </Panel>
      </div>

      <p className="flex items-center gap-2 text-sm text-slate-500">
        <SparkleIcon className="h-4 w-4 text-lime-300" /> Agent Week 01 · Ardaykaab Academy, Hargeisa
      </p>
    </div>
  );
}
