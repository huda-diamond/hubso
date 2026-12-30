// Tests for the file-number search, the chain check (with section 13) and the privacy rule. No AI. Run with: npm test
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { chainWarnings, checkChainFor, compareNames, normalizeAcquisition, parseFileNo, searchPlotFor, type SaleRecord } from "../agent/records";

// The fixed starting records, so demo sales in data/records.json cannot break the tests.
const records: SaleRecord[] = JSON.parse(readFileSync("test-data/records-start.json", "utf8"));

const NO_RECORD = "No record found. This does not prove ownership.";

test("file numbers: spacing and case do not matter", () => {
  for (const s of ["TR 245", "tr245", "T.R. 245", "TR-245", " tr  245 ", "TR No 245"]) assert.deepEqual(parseFileNo(s), { type: "TR", number: "245" }, s);
  for (const s of ["File No 245", "file no. 245", "FILE NO:245", "File 245", "file number 245"]) assert.deepEqual(parseFileNo(s), { type: "File No", number: "245" }, s);
});

test("file numbers: TR 245 and File No 245 are different plots", () => {
  assert.notDeepEqual(parseFileNo("TR 245"), parseFileNo("File No 245"));
  // Cali's TR 245 must not connect to Office B's File No 245 (Ilhaan, Koodbuur).
  assert.equal(checkChainFor(records, "TR 245", "Ilhaan Maxamed Cali", "Iibsi", "B").chain, "broken");
  assert.equal(checkChainFor(records, "File No 245", "Ilhaan Maxamed Cali", "Iibsi", "A").chain, "connected");
  const s = searchPlotFor(records, "TR 245", "B");
  assert.equal(s.ok && s.otherTypeSameNumber, true); // shown only as a note
  assert.deepEqual(s.ok && s.myOfficeRecords, []); // B's File No 245 is not this plot
});

test("no file number, or a number without TR / File No: ask the notary, never guess", () => {
  for (const missing of [null, "", "245", "H-245", "Lambar 245"]) {
    assert.equal(parseFileNo(missing), null, String(missing));
    const r = checkChainFor(records, missing, "Cali Maxamuud Diiriye", "Iibsi", "B");
    assert.equal(r.chain, "unclear");
    assert.match(r.askNotary!, /file number/i);
    const s = searchPlotFor(records, missing, "B");
    assert.equal(s.ok, false);
    assert.match(s.message!, /file number/i);
  }
});

test("acquisition: Somali and English words", () => {
  assert.equal(normalizeAcquisition("Iibsi"), "bought");
  assert.equal(normalizeAcquisition("Waan iibsaday"), "bought");
  assert.equal(normalizeAcquisition("Dhaxal"), "inherited");
  assert.equal(normalizeAcquisition("inherited"), "inherited");
  assert.equal(normalizeAcquisition("Hibo"), "other");
  assert.equal(normalizeAcquisition("Si kale"), "other");
  assert.equal(normalizeAcquisition(""), null);
});

test("names: only an exact name is 'same'", () => {
  assert.equal(compareNames("Hodan Cali Faarax", "hodan  cali faarax"), "same");
  assert.equal(compareNames("Faadumo Axmed Yuusuf", "Fadumo Ahmed Yusuf"), "similar");
  assert.equal(compareNames("Cali Maxamuud Diiriye", "Faadumo Axmed Yuusuf"), "different");
});

test("MAIN DEMO: Cali says he inherited TR 245 -> broken chain AND proof needed (a claim alone does not clear it)", () => {
  const r = checkChainFor(records, "TR 245", "Cali Maxamuud Diiriye", "Dhaxal", "B");
  assert.equal(r.chain, "broken");
  assert.equal(r.proofNeeded, true);
  assert.equal(r.newestRecordOffice, "A");
  assert.equal(r.newestRecord, undefined); // A's details stay hidden from B
  assert.match(r.message!, /Proof needed/);
  assert.match(r.message!, /A claim alone is not enough/);
  assert.doesNotMatch(r.message!, /fraud/i);
  assert.deepEqual(chainWarnings(r), ["broken-chain", "proof-needed"]);
});

test("a broken chain with 'bought' warns 'proof is missing' (no proof-needed)", () => {
  const r = checkChainFor(records, "TR 245", "Cali Maxamuud Diiriye", "Iibsi", "B");
  assert.equal(r.chain, "broken");
  assert.equal(r.proofNeeded, false);
  assert.match(r.message!, /Proof is missing/);
});

test("CLEAN DEMO: Hodan sells File No 310 at Office B -> connected through Office A", () => {
  const r = checkChainFor(records, "File No 310", "Hodan Cali Faarax", "Iibsi", "B");
  assert.equal(r.chain, "connected");
  assert.equal(r.proofNeeded, false);
  assert.equal(r.newestRecordOffice, "A");
  // A connected chain never needs proof, whatever the seller says.
  assert.equal(checkChainFor(records, "File No 310", "Hodan Cali Faarax", "Dhaxal", "B").proofNeeded, false);
});

test("newest sale wins: File No 519 was resold at Office B in 2025", () => {
  assert.equal(checkChainFor(records, "file no. 519", "Ruqiya Maxamed Faarax", "Iibsi", "A").chain, "connected");
  assert.equal(checkChainFor(records, "File No 519", "Cabdillaahi Yuusuf Faarax", "Iibsi", "A").chain, "broken");
});

test("own office records show details: TR 118 inside Office B", () => {
  const r = checkChainFor(records, "TR 118", "Ismaaciil Cawil Xasan", "Iibsi", "B");
  assert.equal(r.chain, "connected");
  assert.equal(r.newestRecord?.ref, "B-2024-019");
  const s = searchPlotFor(records, "tr118", "B");
  assert.equal(s.ok && s.myOfficeRecords?.length, 2);
});

test("no record: the sentence from the plan", () => {
  const r = checkChainFor(records, "TR 777", "Qof Tijaabo Ah", "Iibsi", "A");
  assert.equal(r.chain, "no-record");
  assert.equal(r.message, NO_RECORD);
});

test("a close number (TR 254) is not a match for TR 245", () => {
  const s = searchPlotFor(records, "TR 254", "A");
  assert.deepEqual(s.ok && s.otherOfficesWithRecords, ["B"]);
  assert.equal(checkChainFor(records, "TR 254", "Faadumo Axmed Yuusuf", "Iibsi", "A").chain, "broken");
});

test("a name in another spelling is 'unclear', never 'connected' (and inherited -> proof needed)", () => {
  const r = checkChainFor(records, "TR 245", "Fadumo Ahmed Yusuf", "Dhaxal", "B");
  assert.equal(r.chain, "unclear");
  assert.equal(r.proofNeeded, true);
});

test("PRIVACY: no other office's names, prices or refs ever leave the tools", () => {
  const sellers = ["Qof Tijaabo Ah", ...records.map((r) => r.buyer), ...records.map((r) => r.seller)];
  let checks = 0;
  for (const myOffice of ["A", "B"] as const) {
    // Names in this office's own book are its own clients, so it may see them.
    const ownNames = new Set(records.filter((r) => r.office === myOffice).flatMap((r) => [r.seller, r.buyer]));
    for (const rec of records) {
      const fileNo = `${rec.fileType} ${rec.fileNo}`;
      for (const seller of sellers) {
        for (const acquisition of ["Iibsi", "Dhaxal"]) {
          const out = JSON.stringify([searchPlotFor(records, fileNo, myOffice), checkChainFor(records, fileNo, seller, acquisition, myOffice)]);
          for (const other of records.filter((r) => r.office !== myOffice)) {
            for (const secret of [other.seller, other.buyer, String(other.price), other.ref]) {
              if (secret === seller || ownNames.has(secret)) continue;
              assert.ok(!out.includes(secret), `Office ${myOffice} saw "${secret}" from Office ${other.office}`);
            }
          }
          checks++;
        }
      }
    }
  }
  assert.ok(checks > 600);
});
