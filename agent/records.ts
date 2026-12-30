// Land records: finds a plot by its file number and checks the sale chain. Plain code, no AI. The privacy rule lives here.
import { readFile, writeFile } from "node:fs/promises";
import { dataFile } from "./data-dir";

export type Office = "A" | "B";
export type FileType = "TR" | "File No";
export type Acquisition = "bought" | "inherited" | "other";

export type SaleRecord = {
  ref: string;
  office: Office;
  fileType: FileType; // section 13: a plot is identified by its TR or File No
  fileNo: string;
  district: string;
  seller: string;
  buyer: string;
  acquisition: Acquisition | null; // how the seller got the plot
  price: number | null;
  date: string; // YYYY-MM-DD
};

const recordsFile = () => dataFile("records.json");

// Read the records file every time, so we always see the newest sales.
export async function readRecords(): Promise<SaleRecord[]> {
  return JSON.parse(await readFile(await recordsFile(), "utf8"));
}

// Add one approved sale to this office's book. Only recordSale calls this, after the notary approves.
export async function saveRecord(sale: Omit<SaleRecord, "ref" | "date">): Promise<SaleRecord> {
  const records = await readRecords();
  const date = new Date().toISOString().slice(0, 10);
  const year = date.slice(0, 4);
  const count = records.filter((r) => r.office === sale.office && r.ref.startsWith(`${sale.office}-${year}-`)).length;
  const record = { ref: `${sale.office}-${year}-${String(count + 1).padStart(3, "0")}`, ...sale, date };
  records.push(record);
  await writeFile(await recordsFile(), JSON.stringify(records, null, 2) + "\n");
  return record;
}

// ---------------------------------------------------------------- file numbers

// "TR 245", "tr-245", "T.R. 245"            -> TR 245
// "File No 245", "file no. 245", "FILE 245" -> File No 245
// Spaces, dots, dashes and capital letters do not matter. TR 245 and File No 245 are different plots.
// A number without "TR" or "File No" is not enough: we never guess the type, so we return null.
export function parseFileNo(text: string | null | undefined): { type: FileType; number: string } | null {
  const t = (text ?? "").toUpperCase().replace(/[.:#_\-]/g, " ").replace(/\s+/g, " ").trim();
  const tr = t.match(/^T ?R(?: ?NO)? ?(\d[0-9A-Z/]*)$/);
  if (tr) return { type: "TR", number: tr[1] };
  const file = t.match(/^FILE(?: ?(?:NO|NUMBER|NUM))? ?(\d[0-9A-Z/]*)$/);
  if (file) return { type: "File No", number: file[1] };
  return null;
}

export const showFile = (f: { type: FileType; number: string }) => `${f.type} ${f.number}`;
const recordFile = (r: SaleRecord) => parseFileNo(`${r.fileType} ${r.fileNo}`);
const sameFile = (a: { type: FileType; number: string } | null, b: { type: FileType; number: string } | null) =>
  !!a && !!b && a.type === b.type && a.number === b.number;

// ---------------------------------------------------------------- acquisition

// "Iibsi" / "bought" -> bought, "Dhaxal" / "inherited" -> inherited, "Hibo" / "Kale" / "other" -> other.
export function normalizeAcquisition(text: string | null | undefined): Acquisition | null {
  const t = (text ?? "").toLowerCase();
  if (/dhaxal|dhaxl|inherit/.test(t)) return "inherited";
  if (/hibo|hadiyad|deeq|gift|kale|other/.test(t)) return "other";
  if (/iibs|bought|purchas/.test(t)) return "bought";
  return null;
}

// ---------------------------------------------------------------- names

// A sound key for Somali words written in Somali or English letters.
// "Maxamuud" and "Mohamoud" both become "mhmd". "Cali" and "Ali" both become "l".
function soundKey(word: string): string {
  if (/^\d+$/.test(word)) return word;
  return word
    .replace(/dh/g, "d")
    .replace(/kh/g, "k")
    .replace(/x/g, "h")
    .replace(/c/g, "")
    .replace(/q/g, "k")
    .replace(/[aeiou]/g, "")
    .replace(/(.)\1+/g, "$1");
}

function words(text: string | null | undefined): string[] {
  return (text ?? "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

// "same": exactly the same name. "similar": the same name in another spelling, or with a name more or less.
// "different": another person. Only "same" is certain, so only "same" connects a chain.
export function compareNames(a: string | null | undefined, b: string | null | undefined): "same" | "similar" | "different" {
  const x = words(a);
  const y = words(b);
  if (x.length === 0 || y.length === 0) return "different";
  if (x.join(" ") === y.join(" ")) return "same";
  const n = Math.min(x.length, y.length);
  const kx = x.slice(0, n).map(soundKey).join(" ");
  const ky = y.slice(0, n).map(soundKey).join(" ");
  return n >= 2 && kx === ky ? "similar" : "different";
}

// ---------------------------------------------------------------- privacy

// What one office may see about a record. Its own records: the details.
// Another office's record: only that it exists and which office holds it. Never names or prices.
function ownRecordView(r: SaleRecord) {
  return { ref: r.ref, date: r.date, seller: r.seller, buyer: r.buyer, acquisition: r.acquisition };
}

const NO_FILE = "The file number (TR or File No) is missing or unclear. Please check it with the notary. Hubso never guesses a match.";
const NO_RECORD = "No record found. This does not prove ownership.";

// ---------------------------------------------------------------- search

export function findPlot(records: SaleRecord[], fileNo: string | null | undefined) {
  const file = parseFileNo(fileNo);
  if (!file) return { file: null, matches: [] as SaleRecord[], otherTypeSameNumber: false };
  return {
    file,
    matches: records.filter((r) => sameFile(recordFile(r), file)),
    // For example "File No 245" when we search "TR 245": a different plot, shown only as a note.
    otherTypeSameNumber: records.some((r) => recordFile(r)?.number === file.number && recordFile(r)?.type !== file.type),
  };
}

export function searchPlotFor(records: SaleRecord[], fileNo: string | null | undefined, myOffice: Office) {
  const { file, matches, otherTypeSameNumber } = findPlot(records, fileNo);
  if (!file) {
    return { ok: false, found: false, askNotary: "The file number (TR or File No) is missing or unclear. Ask the notary. Do not guess.", message: NO_FILE };
  }
  const own = matches.filter((r) => r.office === myOffice).sort((p, q) => p.date.localeCompare(q.date));
  const otherOffices = [...new Set(matches.filter((r) => r.office !== myOffice).map((r) => r.office))].sort();
  return {
    ok: true,
    file: showFile(file),
    found: matches.length > 0,
    myOfficeRecords: own.map(ownRecordView), // details: these are this office's own clients
    otherOfficesWithRecords: otherOffices, // only the office letter, nothing else
    otherTypeSameNumber, // true = the same number exists with the other type; that is a different plot
    message: matches.length === 0 ? NO_RECORD : undefined,
  };
}

// ---------------------------------------------------------------- chain

export type Chain = "connected" | "broken" | "unclear" | "no-record";

export function checkChainFor(
  records: SaleRecord[],
  fileNo: string | null | undefined,
  seller: string | null | undefined,
  acquisition: string | null | undefined,
  myOffice: Office,
) {
  const { file, matches } = findPlot(records, fileNo);
  const claim = normalizeAcquisition(acquisition);

  if (!file) return { chain: "unclear" as Chain, proofNeeded: false, acquisition: claim, askNotary: "The file number (TR or File No) is missing or unclear. Ask the notary.", message: NO_FILE };
  if (words(seller).length === 0) return { chain: "unclear" as Chain, proofNeeded: false, acquisition: claim, askNotary: "The seller's name is missing. Ask the notary." };
  if (matches.length === 0) return { chain: "no-record" as Chain, proofNeeded: false, acquisition: claim, file: showFile(file), message: NO_RECORD };

  // The newest sale of this plot, in any office.
  const newestDate = matches.map((r) => r.date).sort().at(-1)!;
  const newest = matches.filter((r) => r.date === newestDate);
  const results = newest.map((r) => compareNames(seller, r.buyer));
  const office = newest[0].office;

  let chain: Chain;
  if (newest.length > 1 && new Set(newest.map((r) => words(r.buyer).join(" "))).size > 1) {
    chain = "unclear"; // two different buyers on the same day: the notary must look
  } else if (results.every((x) => x === "same")) {
    chain = "connected";
  } else if (results.some((x) => x === "similar")) {
    chain = "unclear";
  } else {
    chain = "broken";
  }

  // Section 13: the seller says inherited or other, but the chain does not connect.
  // We still warn: a claim alone does not clear it.
  const proofNeeded = (chain === "broken" || chain === "unclear") && (claim === "inherited" || claim === "other");
  const how = claim === "inherited" ? "inheritance" : "another way (for example a gift)";

  const message = proofNeeded
    ? `Proof needed: the seller says they got the plot by ${how}, but the records of Office ${office} do not show this. A claim alone is not enough. Ask for proof before signing.`
    : {
        connected: `The chain connects: the last recorded buyer (Office ${office}) is the seller in this contract. This does not prove ownership.`,
        broken: `Proof is missing: in the records of Office ${office}, the last recorded buyer is not the seller in this contract. This can be inheritance, a gift or a sale at another office. Check before signing.`,
        unclear: `Not sure (Office ${office}): the names look alike but are not the same. The notary should check the seller's ID before signing.`,
        "no-record": NO_RECORD,
      }[chain];

  return {
    chain,
    proofNeeded,
    acquisition: claim,
    file: showFile(file),
    newestRecordOffice: office,
    // Details only when the newest record is in this office's own book.
    newestRecord: office === myOffice ? ownRecordView(newest[0]) : undefined,
    message,
  };
}

// The warning codes of a chain result, stored in the audit log.
export function chainWarnings(result: { chain: Chain; proofNeeded?: boolean }): string[] {
  const list: string[] = [];
  if (result.chain === "broken" || result.chain === "unclear") list.push(`${result.chain}-chain`);
  if (result.proofNeeded) list.push("proof-needed");
  return list;
}
