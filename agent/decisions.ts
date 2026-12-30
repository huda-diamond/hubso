// Writes the notary's "No" to the audit log. A rejected tool never runs, so the server must do this in code.
import { isToolUIPart, getToolName, type UIMessage } from "ai";
import { addAudit } from "./audit";
import type { Warning } from "./contract-checks";
import { readOutbox } from "./outbox";
import { chainWarnings, checkChainFor, parseFileNo, readRecords, showFile } from "./records";

type ToolInput = { draftId?: string };
type Checked = { fields?: Record<string, { value: string } | null> };

// The newest readContract result in the chat (the fields code checked against the PDF).
function checkedFields(messages: UIMessage[]) {
  for (const m of [...messages].reverse()) {
    for (const p of [...m.parts].reverse()) {
      if (isToolUIPart(p) && getToolName(p) === "readContract" && p.state === "output-available") return (p.output as Checked).fields ?? {};
    }
  }
  return {};
}

export async function logRejections(messages: UIMessage[], office: "A" | "B", notary: string) {
  // Only the newest agent message can hold a fresh answer from the notary.
  const last = [...messages].reverse().find((m) => m.role === "assistant");
  if (!last) return 0;

  // The detail warnings that checkContract found in code in this check, if it ran.
  const detailWarnings: string[] = [];
  for (const p of last.parts) {
    if (isToolUIPart(p) && getToolName(p) === "checkContract" && p.state === "output-available") {
      detailWarnings.push(...((p.output as { warnings?: Warning[] }).warnings ?? []).map((w) => w.code));
    }
  }

  const fields = checkedFields(messages);
  const v = (name: string) => fields[name]?.value ?? null;

  let written = 0;
  for (const part of last.parts) {
    if (!isToolUIPart(part) || part.state !== "approval-responded" || part.approval.approved) continue;
    const input = (part.input ?? {}) as ToolInput;
    const isSale = getToolName(part) === "recordSale";

    // A rejected message: take the file number from the draft that code wrote.
    const draft = isSale ? undefined : (await readOutbox()).find((m) => m.id === input.draftId);
    const parsed = parseFileNo(v("fileNo"));
    const file = draft?.file ?? (parsed ? showFile(parsed) : (v("fileNo") ?? ""));
    const chain = isSale ? checkChainFor(await readRecords(), v("fileNo"), v("seller"), v("acquisition"), office) : null;

    const entry = await addAudit({
      action: isSale ? "rejected" : "message-rejected",
      office,
      notary,
      file,
      chain: chain ? chain.chain : "-",
      warnings: chain ? [...chainWarnings(chain), ...detailWarnings] : [],
      reason: part.approval.reason?.trim() || "Notary rejected.",
      approvalId: part.approval.id, // the same "No" is never written twice
    });
    if (entry) written++;
  }
  return written;
}
