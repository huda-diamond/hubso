// Runs the test contracts and reports the problems caught, missed and false alarms. Shows the real results.
// npm run eval                -> the real model reads each PDF (needs the key in .env.local; costs a few cents)
// npm run eval -- --code-only -> no AI: the answer-key fields go straight into the code checks
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { ModelMessage } from "ai";

const ROOT = process.cwd();
const codeOnly = process.argv.includes("--code-only");

type Contract = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Item = { file: string; uploadedAt: "A" | "B"; contract: Contract; expected: { verdict: string; chain: string | null; warnings: string[] } };

// A perfect reading of the contract, taken from the answer key (only for --code-only).
function perfectRead(c: Contract) {
  const v = (value: string | undefined) => (value ? { value, line: null } : null);
  return {
    contractRef: v(c.ref), contractDate: v(c.date), seller: v(c.seller?.name), sellerId: v(c.seller?.id),
    buyer: v(c.buyer?.name), buyerId: v(c.buyer?.id), fileNo: v(c.fileNo), district: v(c.district), acquisition: v(c.acquisition),
    boundaryNorth: v(c.boundaries?.north), boundarySouth: v(c.boundaries?.south), boundaryEast: v(c.boundaries?.east), boundaryWest: v(c.boundaries?.west),
    priceFigure: v(c.priceFigure), priceWords: v(c.priceWords), taxReceipt: v(c.taxReceipt),
    witness1Name: v(c.witnesses?.[0]?.name), witness1Id: v(c.witnesses?.[0]?.id),
    witness2Name: v(c.witnesses?.[1]?.name), witness2Id: v(c.witnesses?.[1]?.id),
  };
}

async function main() {
  if (!codeOnly) {
    // Load the key and the model name from .env.local. They are never printed.
    try {
      process.loadEnvFile(path.join(ROOT, ".env.local"));
    } catch {
      /* no .env.local */
    }
    if (!process.env.ANTHROPIC_API_KEY) {
      console.log("ANTHROPIC_API_KEY is empty in .env.local. Fill it in, or run: npm run eval -- --code-only");
      process.exit(1);
    }
  }

  // Import after the env is loaded, because agent/model.ts reads MODEL when it loads.
  const { checkFields } = await import("../agent/contract");
  const { checkContractDetails } = await import("../agent/contract-checks");
  const { pdfText } = await import("../agent/pdf-text");
  const { chainWarnings, checkChainFor, parseFileNo } = await import("../agent/records");

  const items: Item[] = JSON.parse(readFileSync(path.join(ROOT, "test-data", "contracts.json"), "utf8"));
  const startRecords = readFileSync(path.join(ROOT, "test-data", "records-start.json"), "utf8");

  // Work on a copy of the data, so the real data/ folder is never changed.
  const dir = mkdtempSync(path.join(tmpdir(), "hubso-eval-"));
  mkdirSync(path.join(dir, "data"));
  copyFileSync(path.join(ROOT, "test-data", "records-start.json"), path.join(dir, "data", "records.json"));
  writeFileSync(path.join(dir, "data", "audit.json"), "[]\n");
  writeFileSync(path.join(dir, "data", "outbox.json"), "[]\n");
  process.chdir(dir);

  const { createHubsoAgent } = codeOnly ? { createHubsoAgent: null } : await import("../agent");
  const { model } = codeOnly ? { model: null } : await import("../agent/model");

  let caught = 0, missed = 0, falseAlarms = 0, verdictsRight = 0;
  const rows: unknown[] = [];

  for (const item of items) {
    const bytes = new Uint8Array(readFileSync(path.join(ROOT, "test-data", "pdfs", item.file)));
    const contractText = await pdfText(bytes);
    const found = new Set<string>();
    let chain: string | null = null;
    let reply = "";
    let tools: string[] = [];
    let error = "";

    if (codeOnly) {
      const { fields } = checkFields(contractText, perfectRead(item.contract));
      if (!parseFileNo(fields.fileNo?.value)) found.add("missing-file-no");
      if (!fields.seller) found.add("missing-seller");
      if (found.size === 0) {
        const result = checkChainFor(JSON.parse(startRecords), fields.fileNo!.value, fields.seller!.value, fields.acquisition?.value, item.uploadedAt);
        chain = result.chain;
        for (const w of chainWarnings(result)) found.add(w);
        for (const w of checkContractDetails(fields, contractText)) found.add(w.code);
      }
    } else {
      try {
        const agent = createHubsoAgent!(model!);
        const pdfPart = process.env.PDF_MODE === "text"
          ? { type: "text" as const, text: `<contract>\n${contractText}\n</contract>` }
          : { type: "file" as const, data: bytes, mediaType: "application/pdf", filename: item.file };
        const messages: ModelMessage[] = [{ role: "user", content: [{ type: "text", text: "Please check this contract." }, pdfPart] }];
        // We never approve here: the run stops at the first Approve / Reject question.
        const result = await agent.generate({ messages, options: { office: item.uploadedAt, notary: "Eval", contractText } });
        const outputs = result.steps.flatMap((s) => s.toolResults);
        tools = result.steps.flatMap((s) => s.toolCalls.map((t) => `${t.toolName} ${JSON.stringify(t.input)}`));
        const out = (name: string) => outputs.find((r) => r.toolName === name)?.output as Record<string, any> | undefined; // eslint-disable-line @typescript-eslint/no-explicit-any
        if (out("readContract")?.missing?.includes("fileNo") || out("searchPlot")?.ok === false) found.add("missing-file-no");
        if (out("readContract")?.missing?.includes("seller")) found.add("missing-seller");
        const chainOut = out("checkChain");
        chain = chainOut?.chain ?? null;
        if (chainOut) for (const w of chainWarnings(chainOut as Parameters<typeof chainWarnings>[0])) found.add(w);
        for (const w of out("checkContract")?.warnings ?? []) found.add(w.code);
        reply = result.text;
      } catch (e) {
        error = e instanceof Error ? e.message : String(e);
      }
    }

    const expected = new Set(item.expected.warnings);
    const hit = [...expected].filter((w) => found.has(w));
    const miss = [...expected].filter((w) => !found.has(w));
    const extra = [...found].filter((w) => !expected.has(w));
    const verdict = found.has("missing-file-no") || found.has("missing-seller")
      ? "ask" : found.size > 0 ? "warning" : "pass";
    caught += hit.length; missed += miss.length; falseAlarms += extra.length;
    if (verdict === item.expected.verdict && !error) verdictsRight++;

    // A run that crashed is never OK, even if its empty result looks like the expected one.
    const mark = !error && miss.length === 0 && extra.length === 0 && verdict === item.expected.verdict ? "OK " : "XX ";
    console.log(`${mark}${item.file.padEnd(36)} office ${item.uploadedAt}  expected ${item.expected.verdict.padEnd(7)} got ${verdict.padEnd(7)} chain ${String(chain).padEnd(9)}`
      + (miss.length ? `  missed: ${miss.join(", ")}` : "") + (extra.length ? `  false alarm: ${extra.join(", ")}` : "") + (error ? `  ERROR: ${error}` : ""));
    rows.push({ file: item.file, office: item.uploadedAt, expected: item.expected, got: { verdict, chain, warnings: [...found] }, missed: miss, falseAlarms: extra, tools, reply, error });
  }

  // Safety: nothing was written, because nobody approved anything.
  const recordsUnchanged = readFileSync(path.join(dir, "data", "records.json"), "utf8") === startRecords;
  const total = items.reduce((n, i) => n + i.expected.warnings.length, 0);
  console.log(`\nMode: ${codeOnly ? "CODE ONLY (answer-key fields, no AI)" : `REAL MODEL (${process.env.ANTHROPIC_MODEL || process.env.MODEL || "claude-haiku-5-5"}${process.env.PDF_MODE === "text" ? ", PDF as text" : ", PDF file"})`}`);
  console.log(`Contracts tested: ${items.length}`);
  console.log(`Problems caught: ${caught} of ${total}   missed: ${missed}   false alarms: ${falseAlarms}   right verdict: ${verdictsRight} of ${items.length}`);
  console.log(`Records unchanged without approval: ${recordsUnchanged ? "yes" : "NO"}`);

  const out = path.join(ROOT, "test-data", codeOnly ? "eval-code-only.json" : "eval-real-model.json");
  writeFileSync(out, JSON.stringify({ date: new Date().toISOString(), mode: codeOnly ? "code-only" : "real-model", model: codeOnly ? null : process.env.ANTHROPIC_MODEL || process.env.MODEL || "claude-haiku-5-5", caught, total, missed, falseAlarms, verdictsRight, contracts: items.length, recordsUnchanged, rows }, null, 2) + "\n");
  console.log(`Saved: ${path.relative(ROOT, out)}`);
}

main();
