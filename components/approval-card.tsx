// The decision card: Approve, Reject or Request more proof. Nothing is written before the notary confirms.
// "Request more proof" is an honest Reject: the sale is not recorded, and the audit log says "More proof requested".
"use client";
import { useState } from "react";
import { chainTone, type ChainOutput } from "./chain-banner";
import { ConfirmDialog } from "./confirm-dialog";
import type { DetailWarning } from "./details-box";
import { AlertIcon } from "./icons";
import { Panel } from "./panel";
import { StatusPill } from "./status-pill";
import { btn, field, monoLabel } from "./ui";

export type CheckedFields = Record<string, { value: string; line: string } | null>;

type Choice = "approve" | "reject" | "proof" | null;

export function ApprovalCard({
  contract,
  chain,
  details,
  onAnswer,
}: {
  contract: CheckedFields;
  chain: ChainOutput | undefined;
  details: DetailWarning[];
  onAnswer: (approved: boolean, reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [choice, setChoice] = useState<Choice>(null);
  // The details that code checked against the PDF (readContract), not what the model typed.
  const v = (name: string) => contract[name]?.value ?? null;
  const sale = { fileNo: v("fileNo"), district: v("district"), seller: v("seller"), buyer: v("buyer"), acquisition: v("acquisition"), price: v("priceFigure") };
  const tone = chain ? chainTone(chain) : "info";
  const warn = tone === "warn" || tone === "wait";
  const warning = chain?.proofNeeded ? "proof needed (a claim alone is not enough)" : chain?.chain === "broken" ? "proof is missing" : "not sure";

  const facts = [
    { label: "File", value: `${sale.fileNo ?? "No file number"}${sale.district ? `, ${sale.district}` : ""}` },
    { label: "Seller → buyer", value: `${sale.seller} → ${sale.buyer}` },
    { label: "Price", value: sale.price ?? "not stated" },
    { label: "How the seller got it", value: sale.acquisition ?? "not stated" },
  ];

  function confirm() {
    const typed = reason.trim();
    if (choice === "approve") onAnswer(true, typed);
    if (choice === "reject") onAnswer(false, typed);
    if (choice === "proof") onAnswer(false, typed ? `More proof requested: ${typed}` : "More proof requested");
    setChoice(null);
  }

  return (
    <Panel
      attention
      head={
        <>
          <StatusPill tone="wait">Needs your decision</StatusPill>
          <h2 className="text-lg font-semibold">Record this sale?</h2>
          <span className="text-sm text-slate-500">You decide. Hubso does not prove ownership.</span>
        </>
      }
    >
      <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
        {facts.map((f) => (
          <div key={f.label} className="min-w-0">
            <dt className="text-sm text-slate-500">{f.label}</dt>
            <dd className="mt-1 text-lg font-semibold break-words text-white">{f.value}</dd>
          </div>
        ))}
      </dl>

      {warn && (
        <p
          className={`mt-5 flex items-center gap-3 rounded-lg px-4 py-3 text-lg font-semibold ring-1 ${
            tone === "wait" ? "bg-amber-500/15 text-amber-300 ring-amber-500/30" : "bg-red-500/15 text-red-300 ring-red-500/30"
          }`}
        >
          <AlertIcon className="h-5 w-5 shrink-0" />
          Warning: {warning}. Check before you approve.
        </p>
      )}
      {details.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5 pl-1 text-lg text-red-300">
          {details.map((w) => (
            <li key={w.code + w.text} className="flex gap-3">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" aria-hidden />
              {w.text}
            </li>
          ))}
        </ul>
      )}

      <label className="mt-6 block">
        <span className={monoLabel}>Reason (optional, saved in the audit log)</span>
        <input className={`${field} mt-2`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Example: proof of sale is missing" />
      </label>

      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => setChoice("approve")} className={btn.ok}>
          Approve
        </button>
        <button type="button" onClick={() => setChoice("reject")} className={btn.danger}>
          Reject
        </button>
        <button type="button" onClick={() => setChoice("proof")} className={btn.secondary}>
          Request more proof
        </button>
      </div>

      <ConfirmDialog
        open={choice === "approve"}
        title="Record this sale?"
        confirmLabel="Yes, record it"
        tone="ok"
        onConfirm={confirm}
        onCancel={() => setChoice(null)}
      >
        <p>
          <span className="font-mono text-white">{sale.fileNo ?? "No file number"}</span> · {sale.seller} → {sale.buyer}
        </p>
        <p>The sale is written to this office&apos;s records and your decision goes to the audit log.</p>
        {warn && <p className="font-semibold text-amber-300">There is a warning: {warning}.</p>}
      </ConfirmDialog>

      <ConfirmDialog open={choice === "reject"} title="Reject this sale?" confirmLabel="Yes, reject" tone="danger" onConfirm={confirm} onCancel={() => setChoice(null)}>
        <p>Nothing is recorded. Your decision{reason.trim() ? " and your reason go" : " goes"} to the audit log.</p>
      </ConfirmDialog>

      <ConfirmDialog open={choice === "proof"} title="Ask for more proof?" confirmLabel="Yes, ask for proof" tone="primary" onConfirm={confirm} onCancel={() => setChoice(null)}>
        <p>The sale is not recorded now. The audit log saves it as rejected with the reason &quot;More proof requested&quot;.</p>
        <p>When the proof arrives, start a new check.</p>
      </ConfirmDialog>
    </Panel>
  );
}
