// The Send / Do not send card (Dir / Ha dirin) for a message to another office. The notary reads the exact text first.
// The message text itself comes from the code in agent/ and is shown as it is.
"use client";
import { useState } from "react";
import { Panel } from "./panel";
import { StatusPill } from "./status-pill";
import { btn, field, monoLabel } from "./ui";

export function MessageApprovalCard({
  draft,
  onAnswer,
}: {
  draft: { to?: string; text?: string } | undefined;
  onAnswer: (approved: boolean, reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const to = draft?.to ?? "the other office";
  return (
    <Panel
      attention
      head={
        <>
          <StatusPill tone="wait">Needs your decision</StatusPill>
          <h2 className="text-lg font-semibold">Message to {to}: send it?</h2>
        </>
      }
    >
      <blockquote className="rounded-xl border border-white/10 border-l-white/50 bg-[#060606] px-5 py-4 font-mono text-base leading-relaxed text-slate-200 [border-left-width:3px]">
        {draft?.text ?? "(text not found)"}
      </blockquote>
      <p className="mt-3 text-sm text-slate-500">No names or prices. Sending is simulated in this demo.</p>
      <label className="mt-6 block">
        <span className={monoLabel}>Reason (optional)</span>
        <input className={`${field} mt-2`} value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => onAnswer(true, reason)} className={btn.primary}>
          Send
        </button>
        <button type="button" onClick={() => onAnswer(false, reason)} className={btn.secondary}>
          Do not send
        </button>
      </div>
    </Panel>
  );
}
