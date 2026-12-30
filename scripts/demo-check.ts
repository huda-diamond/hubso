// Runs the whole demo through the real server, the way the screen does it: upload, Approve / Reject, audit log.
// Start the app first (npm run dev), then: npm run demo-check   (uses the real model; costs a few cents)
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { DefaultChatTransport, getToolName, isToolUIPart, readUIMessageStream, type UIMessage } from "ai";

const BASE = process.argv[2] ?? "http://localhost:3000";
const NOTARY = "Nootaayo Tijaabo";

function resetData() {
  copyFileSync("test-data/records-start.json", "data/records.json");
  writeFileSync("data/audit.json", "[]\n");
  writeFileSync("data/outbox.json", "[]\n");
}

// One check: upload the PDF, then answer every Approve / Reject question with `decide`.
async function runCheck(file: string, office: "A" | "B", decide: (tool: string) => boolean) {
  const transport = new DefaultChatTransport({ api: `${BASE}/api/check`, body: { office, notary: NOTARY } });
  const pdf = readFileSync(`test-data/pdfs/${file}`).toString("base64");
  const user: UIMessage = {
    id: "u1", role: "user",
    parts: [{ type: "text", text: "Please check this contract." }, { type: "file", mediaType: "application/pdf", filename: file, url: `data:application/pdf;base64,${pdf}` }],
  };
  let assistant: UIMessage | undefined;

  for (let round = 1; round <= 4; round++) {
    const messages = assistant ? [user, assistant] : [user];
    const stream = await transport.sendMessages({ trigger: "submit-message", chatId: file, messageId: undefined, messages, abortSignal: undefined });
    for await (const m of readUIMessageStream({ message: assistant, stream, onError: (e) => console.log("  STREAM ERROR:", e instanceof Error ? e.message : e) })) assistant = m;
    if (!assistant) throw new Error("no answer");

    // Answer the open questions, like the Ansixi / Diid buttons do.
    const open = assistant.parts.filter((p) => isToolUIPart(p) && p.state === "approval-requested");
    if (open.length === 0) break;
    assistant = {
      ...assistant,
      parts: assistant.parts.map((p) => {
        if (!isToolUIPart(p) || p.state !== "approval-requested") return p;
        const approved = decide(getToolName(p));
        console.log(`  notary ${approved ? "APPROVES" : "REJECTS"} ${getToolName(p)}`);
        return { ...p, state: "approval-responded", approval: { id: p.approval.id, approved, reason: approved ? undefined : "Proof is missing" } } as unknown as typeof p;
      }),
    };
  }

  const steps = assistant!.parts.filter(isToolUIPart).map((p) => `${getToolName(p)}:${p.state}`);
  const text = assistant!.parts.filter((p) => p.type === "text").map((p) => (p as { text: string }).text).join(" ").trim();
  console.log(`  steps: ${steps.join("  ")}`);
  console.log(`  Hubso says: ${text.slice(0, 400)}`);
}

async function main() {
  resetData();
  console.log("1) CLEAN: Hodan sells File No 310 at Office B, notary approves");
  await runCheck("01-clean-FileNo310.pdf", "B", () => true);
  console.log("\n2) CALI: TR 245 at Office B, notary sends the message, then rejects the sale");
  await runCheck("02-cali-TR245.pdf", "B", (tool) => tool === "sendMessage");

  const audit = await (await fetch(`${BASE}/api/audit?office=B`)).json();
  const records = JSON.parse(readFileSync("data/records.json", "utf8"));
  console.log("\nAudit log, Office B (newest first):");
  for (const e of audit) console.log(`  ${e.action.padEnd(16)} ${e.file.padEnd(12)} chain=${e.chain.padEnd(10)} warnings=${e.warnings.join(",") || "-"}`);
  console.log(`\nRecords: ${records.length} (was 9). New: ${records.slice(9).map((r: { fileType: string; fileNo: string; seller: string }) => `${r.fileType} ${r.fileNo} by ${r.seller}`).join("; ") || "none"}`);
  console.log(`Office A sees in its audit log: ${JSON.stringify(await (await fetch(`${BASE}/api/audit?office=A`)).json())}`);
  resetData();
  console.log("\nData is back to the start, ready for the real demo.");
}

main();
