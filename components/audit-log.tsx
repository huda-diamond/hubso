// The audit log of this office: every Approve, Reject, message and block, newest first.
import { Panel } from "./panel";
import { StatusPill, type Tone } from "./status-pill";

export type AuditRow = {
  action: string;
  notary: string;
  file: string;
  chain: string;
  warnings: string[];
  reason: string;
  time: string;
};

export const ACTIONS: Record<string, { label: string; tone: Tone }> = {
  approved: { label: "Approved", tone: "ok" },
  rejected: { label: "Rejected", tone: "warn" },
  blocked: { label: "Blocked by code", tone: "warn" },
  "message-sent": { label: "Message sent", tone: "info" },
  "message-rejected": { label: "Message not sent", tone: "wait" },
};

export const CHAIN_TONE: Record<string, Tone> = { connected: "ok", broken: "warn", unclear: "wait", "no-record": "info" };
const CHAIN_SO: Record<string, string> = { connected: "connected", broken: "broken", unclear: "not sure", "no-record": "no record" };

export function AuditLog({
  office,
  rows,
  title = "Audit log",
  emptyText = "No decisions recorded yet.",
}: {
  office: string;
  rows: AuditRow[];
  title?: string;
  emptyText?: string;
}) {
  return (
    <Panel
      head={
        <>
          <h2 className="text-lg font-semibold">{title}</h2>
          <StatusPill tone="info">Office {office}</StatusPill>
        </>
      }
      right={<span className="text-sm text-slate-500">Only this office&apos;s decisions are shown.</span>}
    >
      {rows.length === 0 ? (
        <p className="py-6 text-center text-lg text-slate-500">{emptyText}</p>
      ) : (
        <div className="-mx-5 -my-2 overflow-x-auto">
          <table className="w-full text-left text-base">
            <thead className="border-b border-white/10 font-mono text-xs tracking-[0.15em] text-slate-500 uppercase">
              <tr>
                {["Time", "Decision", "File", "Chain", "Warnings", "Notary", "Reason"].map((h) => (
                  <th key={h} className="px-5 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const action = ACTIONS[r.action] ?? { label: r.action, tone: "info" as Tone };
                return (
                  <tr key={r.time + r.action} className="border-b border-white/5 align-top last:border-0 hover:bg-white/[0.02]">
                    <td className="px-5 py-3 font-mono text-sm whitespace-nowrap text-slate-400">
                      {new Date(r.time).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })}
                    </td>
                    <td className="px-5 py-3">
                      <StatusPill tone={action.tone}>{action.label}</StatusPill>
                    </td>
                    <td className="px-5 py-3 font-mono whitespace-nowrap text-white">{r.file}</td>
                    <td className="px-5 py-3">{CHAIN_TONE[r.chain] ? <StatusPill tone={CHAIN_TONE[r.chain]}>{CHAIN_SO[r.chain]}</StatusPill> : <span className="text-slate-600">-</span>}</td>
                    <td className="px-5 py-3 font-mono text-sm text-red-300">
                      {r.warnings.length === 0 ? (
                        <span className="text-slate-600">-</span>
                      ) : (
                        r.warnings.map((w) => (
                          <span key={w} className="block whitespace-nowrap">
                            {w}
                          </span>
                        ))
                      )}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-slate-200">{r.notary}</td>
                    <td className="px-5 py-3 text-slate-300">{r.reason}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
