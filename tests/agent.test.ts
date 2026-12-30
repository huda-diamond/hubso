// Tests the whole agent loop with a fake model (no API key, no cost): tools, approval, audit log and privacy.
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { test } from "node:test";
import type { ModelMessage, UIMessage } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { createHubsoAgent } from "../agent";
import { logRejections } from "../agent/decisions";
import { pdfText } from "../agent/pdf-text";

const ROOT = process.cwd();
const contracts = JSON.parse(readFileSync(path.join(ROOT, "test-data", "contracts.json"), "utf8"));
const startRecords = JSON.parse(readFileSync(path.join(ROOT, "test-data", "records-start.json"), "utf8"));

// Each test gets its own copy of the data, so the real data/ folder is never touched.
function freshData() {
  const dir = mkdtempSync(path.join(tmpdir(), "hubso-test-"));
  mkdirSync(path.join(dir, "data"));
  copyFileSync(path.join(ROOT, "test-data", "records-start.json"), path.join(dir, "data", "records.json"));
  writeFileSync(path.join(dir, "data", "audit.json"), "[]\n");
  process.chdir(dir);
  return {
    records: () => JSON.parse(readFileSync(path.join(dir, "data", "records.json"), "utf8")),
    audit: () => JSON.parse(readFileSync(path.join(dir, "data", "audit.json"), "utf8")),
  };
}

const usage = {
  inputTokens: { total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 5, text: 5, reasoning: undefined },
};
const call = (id: string, toolName: string, input: unknown) => ({ type: "tool-call" as const, toolCallId: id, toolName, input: JSON.stringify(input) });
const step = (...content: Array<ReturnType<typeof call> | { type: "text"; text: string }>) => ({
  content,
  finishReason: { unified: (content.some((c) => c.type === "tool-call") ? "tool-calls" : "stop") as "tool-calls" | "stop", raw: undefined },
  usage,
  warnings: [],
});
const say = (text: string) => ({ type: "text" as const, text });

// What a good model would send to readContract for one of our test contracts.
function readInput(c: (typeof contracts)[number]["contract"]) {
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

async function start(file: string) {
  const bytes = new Uint8Array(readFileSync(path.join(ROOT, "test-data", "pdfs", file)));
  const contractText = await pdfText(bytes);
  const messages: ModelMessage[] = [
    { role: "user", content: [{ type: "text", text: "Please check this contract." }, { type: "file", data: bytes, mediaType: "application/pdf", filename: file }] },
  ];
  return { contractText, messages };
}

function toolOutput(result: { steps: Array<{ toolResults: Array<{ toolName: string; output: unknown }> }> }, name: string) {
  return result.steps.flatMap((s) => s.toolResults).find((r) => r.toolName === name)?.output as Record<string, unknown> | undefined;
}

// A tool that ran after the notary said yes: its result is in the response messages.
function approvedOutput(result: { responseMessages: ModelMessage[] }, name: string) {
  for (const m of result.responseMessages) {
    if (m.role !== "tool") continue;
    for (const part of m.content) {
      if (part.type === "tool-result" && part.toolName === name && part.output.type === "json") return part.output.value as Record<string, unknown>;
    }
  }
  return undefined;
}

// Names, prices and refs of Office A. Office B must never see them.
const officeASecrets = startRecords.filter((r: { office: string }) => r.office === "A").flatMap((r: { seller: string; buyer: string; price: number; ref: string }) => [r.seller, r.buyer, String(r.price), r.ref]);

test("Cali at Office B: broken chain, the sale waits for the notary, and 'No' is logged", async () => {
  const data = freshData();
  const c = contracts.find((x: { file: string }) => x.file === "02-cali-TR245.pdf").contract;
  const { contractText, messages } = await start("02-cali-TR245.pdf");
  const sale = { fileNo: c.fileNo, district: c.district, seller: c.seller.name, buyer: c.buyer.name, acquisition: c.acquisition, price: c.priceFigure };
  const model = new MockLanguageModelV4({
    doGenerate: [
      step(call("1", "readContract", readInput(c))),
      // The model tries to choose Office A itself. The tool must ignore it and use the server's office.
      step(call("2", "searchPlot", { fileNo: c.fileNo, office: "A" })),
      step(call("3", "checkChain", { fileNo: c.fileNo, seller: c.seller.name, acquisition: c.acquisition })),
      step(say("Proof is missing. Hubso does not prove ownership."), call("4", "recordSale", sale)),
      step(say("Rejected. The decision is in the audit log.")),
    ],
  });
  const agent = createHubsoAgent(model);
  const options = { office: "B" as const, notary: "Nootaayo Tijaabo", contractText };

  const first = await agent.generate({ messages, options });
  assert.equal(toolOutput(first, "checkChain")?.chain, "broken");
  assert.equal(toolOutput(first, "checkChain")?.newestRecordOffice, "A");
  assert.equal(toolOutput(first, "checkChain")?.proofNeeded, true, "Cali says inherited: proof needed");
  assert.deepEqual(toolOutput(first, "searchPlot")?.otherOfficesWithRecords, ["A"]);
  const request = first.content.find((p) => p.type === "tool-approval-request");
  assert.ok(request, "recordSale must wait for the notary");
  assert.equal(data.records().length, startRecords.length, "nothing is written before the notary answers");

  // The notary says no.
  messages.push(...first.responseMessages);
  messages.push({ role: "tool", content: [{ type: "tool-approval-response", approvalId: request.approvalId, approved: false, reason: "Proof is missing" }] });
  const second = await agent.generate({ messages, options });
  assert.match(second.text, /Rejected/);
  assert.equal(data.records().length, startRecords.length, "a rejected sale is never written");

  // The server writes the "No" to the audit log (the rejected tool itself never runs).
  const ui: UIMessage[] = [{
    id: "m1", role: "assistant",
    parts: [
      { type: "tool-readContract", toolCallId: "1", state: "output-available", input: {}, output: toolOutput(first, "readContract") },
      { type: "tool-recordSale", toolCallId: "4", state: "approval-responded", input: {}, approval: { id: request.approvalId, approved: false, reason: "Proof is missing" } },
    ],
  }];
  assert.equal(await logRejections(ui, "B", "Nootaayo Tijaabo"), 1);
  assert.equal(await logRejections(ui, "B", "Nootaayo Tijaabo"), 0, "the same 'No' is not written twice");
  const [entry] = data.audit();
  assert.equal(entry.action, "rejected");
  assert.equal(entry.chain, "broken");
  assert.deepEqual(entry.warnings, ["broken-chain", "proof-needed"]);

  // PRIVACY: nothing the model saw, in any step, holds Office A's names, prices or refs.
  const seen = JSON.stringify(model.doGenerateCalls.map((x) => x.prompt));
  for (const secret of officeASecrets) assert.ok(!seen.includes(secret), `the model saw "${secret}" from Office A`);
});

test("Hodan at Office B: chain connected, the notary approves, the sale is recorded", async () => {
  const data = freshData();
  const c = contracts.find((x: { file: string }) => x.file === "01-clean-FileNo310.pdf").contract;
  const { contractText, messages } = await start("01-clean-FileNo310.pdf");
  const sale = { fileNo: c.fileNo, district: c.district, seller: c.seller.name, buyer: c.buyer.name, acquisition: c.acquisition, price: c.priceFigure };
  const model = new MockLanguageModelV4({
    doGenerate: [
      step(call("1", "readContract", readInput(c))),
      step(call("2", "searchPlot", { fileNo: c.fileNo })),
      step(call("3", "checkChain", { fileNo: c.fileNo, seller: c.seller.name, acquisition: c.acquisition })),
      step(say("The chain connects."), call("4", "recordSale", sale)),
      step(say("Recorded.")),
    ],
  });
  const agent = createHubsoAgent(model);
  const options = { office: "B" as const, notary: "Nootaayo Tijaabo", contractText };

  const first = await agent.generate({ messages, options });
  assert.equal(toolOutput(first, "checkChain")?.chain, "connected");
  const request = first.content.find((p) => p.type === "tool-approval-request");
  assert.ok(request);

  messages.push(...first.responseMessages);
  messages.push({ role: "tool", content: [{ type: "tool-approval-response", approvalId: request.approvalId, approved: true }] });
  const second = await agent.generate({ messages, options });
  const out = approvedOutput(second, "recordSale");
  assert.equal(out?.recorded, true);
  assert.equal(out?.chain, "connected");

  const added = data.records().at(-1);
  assert.equal(added.office, "B");
  assert.equal(added.fileType, "File No");
  assert.equal(added.fileNo, "310");
  assert.equal(added.acquisition, "bought");
  assert.equal(added.seller, "Hodan Cali Faarax");
  assert.equal(added.price, 24000);
  const [entry] = data.audit();
  assert.equal(entry.action, "approved");
  assert.deepEqual(entry.warnings, []);

  // Hodan's name is in the uploaded contract (she is the seller), so it may appear. Nothing else from Office A may.
  const seen = JSON.stringify(model.doGenerateCalls.map((x) => x.prompt));
  for (const secret of officeASecrets.filter((x: string) => !contractText.includes(x))) {
    assert.ok(!seen.includes(secret), `the model saw "${secret}" from Office A`);
  }
});

test("recordSale refuses when the search and chain check did not run", async () => {
  const data = freshData();
  const c = contracts.find((x: { file: string }) => x.file === "02-cali-TR245.pdf").contract;
  const { contractText, messages } = await start("02-cali-TR245.pdf");
  const model = new MockLanguageModelV4({
    doGenerate: [
      step(call("1", "readContract", readInput(c))),
      step(call("2", "recordSale", { fileNo: c.fileNo, district: c.district, seller: c.seller.name, buyer: c.buyer.name, acquisition: c.acquisition, price: c.priceFigure })),
      step(say("Not recorded.")),
    ],
  });
  const agent = createHubsoAgent(model);
  const options = { office: "B" as const, notary: "Nootaayo Tijaabo", contractText };
  const first = await agent.generate({ messages, options });
  const request = first.content.find((p) => p.type === "tool-approval-request")!;
  messages.push(...first.responseMessages);
  messages.push({ role: "tool", content: [{ type: "tool-approval-response", approvalId: request.approvalId, approved: true }] });
  const second = await agent.generate({ messages, options });
  assert.equal(approvedOutput(second, "recordSale")?.recorded, false);
  assert.equal(data.records().length, startRecords.length);
  assert.equal(data.audit()[0].action, "blocked");
});

test("a name that is not in the PDF is not used (readContract) and not recorded (recordSale)", async () => {
  const data = freshData();
  const c = contracts.find((x: { file: string }) => x.file === "02-cali-TR245.pdf").contract;
  const { contractText, messages } = await start("02-cali-TR245.pdf");
  const fake = "Faadumo Axmed Yuusuf"; // the model "reads" the earlier buyer as the seller
  const model = new MockLanguageModelV4({
    doGenerate: [
      step(call("1", "readContract", { ...readInput(c), seller: { value: fake, line: "Magaca: " + fake } })),
      step(call("2", "searchPlot", { fileNo: c.fileNo })),
      step(call("3", "checkChain", { fileNo: c.fileNo, seller: fake, acquisition: c.acquisition })),
      step(call("4", "recordSale", { fileNo: c.fileNo, district: c.district, seller: fake, buyer: c.buyer.name, acquisition: c.acquisition, price: c.priceFigure })),
      step(say("Not recorded.")),
    ],
  });
  const agent = createHubsoAgent(model);
  const options = { office: "B" as const, notary: "Nootaayo Tijaabo", contractText };
  const first = await agent.generate({ messages, options });
  const read = toolOutput(first, "readContract") as { fields: Record<string, unknown>; notInPdf: string[] };
  assert.equal(read.fields.seller, null);
  assert.deepEqual(read.notInPdf, ["seller"]);
  const request = first.content.find((p) => p.type === "tool-approval-request")!;
  messages.push(...first.responseMessages);
  messages.push({ role: "tool", content: [{ type: "tool-approval-response", approvalId: request.approvalId, approved: true }] });
  const second = await agent.generate({ messages, options });
  assert.equal(approvedOutput(second, "recordSale")?.recorded, false);
  assert.equal(data.records().length, startRecords.length);
});

test("FULL DEMO: Cali at B: warning, message to Office A (no names), notary sends it, then rejects the sale", async () => {
  const data = freshData();
  writeFileSync("data/outbox.json", "[]\n");
  const c = contracts.find((x: { file: string }) => x.file === "02-cali-TR245.pdf").contract;
  const { contractText, messages } = await start("02-cali-TR245.pdf");
  const sale = { fileNo: c.fileNo, district: c.district, seller: c.seller.name, buyer: c.buyer.name, acquisition: c.acquisition, price: c.priceFigure };
  const model = new MockLanguageModelV4({
    doGenerate: [
      step(call("1", "readContract", readInput(c))),
      step(call("2", "searchPlot", { fileNo: c.fileNo })),
      step(call("3", "checkChain", { fileNo: c.fileNo, seller: c.seller.name, acquisition: c.acquisition })),
      step(call("4", "checkContract", {})),
      step(call("5", "draftMessage", { fileNo: c.fileNo })),
      step(call("6", "sendMessage", { draftId: "MSG-1" })),
      step(say("Proof is missing."), call("7", "recordSale", sale)),
      step(say("Rejected. The decision is in the audit log.")),
    ],
  });
  const agent = createHubsoAgent(model);
  const options = { office: "B" as const, notary: "Nootaayo Tijaabo", contractText };

  const first = await agent.generate({ messages, options });
  assert.deepEqual(toolOutput(first, "checkContract")?.warnings, [], "Cali's contract is complete: only the chain is wrong");
  const draft = toolOutput(first, "draftMessage") as { draftId: string; to: string; text: string };
  assert.equal(draft.to, "Office A");
  for (const secret of [...officeASecrets, c.seller.name, c.buyer.name, "25,000", "25000"]) {
    assert.ok(!draft.text.includes(secret), `the message holds "${secret}"`);
  }
  const ask1 = first.content.find((p) => p.type === "tool-approval-request")!;
  assert.equal(JSON.parse(readFileSync("data/outbox.json", "utf8"))[0].status, "draft", "nothing is sent before the notary says yes");

  // The notary sends the message.
  messages.push(...first.responseMessages);
  messages.push({ role: "tool", content: [{ type: "tool-approval-response", approvalId: ask1.approvalId, approved: true }] });
  const second = await agent.generate({ messages, options });
  assert.equal(approvedOutput(second, "sendMessage")?.sent, true);
  assert.equal(JSON.parse(readFileSync("data/outbox.json", "utf8"))[0].status, "sent");

  // The notary rejects the sale.
  const ask2 = second.content.find((p) => p.type === "tool-approval-request")!;
  messages.push(...second.responseMessages);
  messages.push({ role: "tool", content: [{ type: "tool-approval-response", approvalId: ask2.approvalId, approved: false }] });
  await agent.generate({ messages, options });
  assert.equal(data.records().length, startRecords.length);
  await logRejections([{ id: "m", role: "assistant", parts: [
    { type: "tool-recordSale", toolCallId: "7", state: "approval-responded", input: sale, approval: { id: ask2.approvalId, approved: false } },
  ] }], "B", "Nootaayo Tijaabo");
  assert.deepEqual(data.audit().map((e: { action: string }) => e.action), ["message-sent", "rejected"]);

  const seen = JSON.stringify(model.doGenerateCalls.map((x) => x.prompt));
  for (const secret of officeASecrets) assert.ok(!seen.includes(secret), `the model saw "${secret}" from Office A`);
});

test("seller and buyer swapped by the model: code puts them back using the PDF headings", async () => {
  freshData();
  const c = contracts.find((x: { file: string }) => x.file === "01-clean-FileNo310.pdf").contract;
  const { contractText, messages } = await start("01-clean-FileNo310.pdf");
  const swapped = { ...readInput(c), seller: { value: c.buyer.name, line: null }, buyer: { value: c.seller.name, line: null } };
  const model = new MockLanguageModelV4({
    doGenerate: [
      step(call("1", "readContract", swapped)),
      // The model also sends the wrong seller here. The tool ignores it and uses the checked fields.
      step(call("2", "checkChain", { seller: c.buyer.name })),
      step(say("OK")),
    ],
  });
  const result = await createHubsoAgent(model).generate({ messages, options: { office: "B", notary: "Nootaayo Tijaabo", contractText } });
  const read = toolOutput(result, "readContract") as { fields: Record<string, { value: string } | null>; notes: string[] };
  assert.equal(read.fields.seller?.value, "Hodan Cali Faarax");
  assert.equal(read.fields.buyer?.value, "Maxamed Xuseen Nuur");
  assert.match(read.notes.join(" "), /swapped/);
  assert.equal(toolOutput(result, "checkChain")?.chain, "connected");
});
