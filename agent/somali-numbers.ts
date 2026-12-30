// Turns a price written in Somali words into a number, in code. "Shan iyo labaatan kun oo doollar" = 25000.
const UNITS: Record<string, number> = {
  kow: 1, hal: 1, laba: 2, saddex: 3, sadex: 3, afar: 4, shan: 5, lix: 6,
  toddoba: 7, todoba: 7, siddeed: 8, sideed: 8, sagaal: 9, toban: 10,
};
const TENS: Record<string, number> = {
  labaatan: 20, labatan: 20, soddon: 30, sodon: 30, afartan: 40, konton: 50,
  lixdan: 60, toddobaatan: 70, todobaatan: 70, siddeetan: 80, sideetan: 80, sagaashan: 90,
};
const SKIP = new Set(["iyo", "oo", "doollar", "dollar", "doolar", "dollars", "usd", "keliya", "kaliya"]);

// Returns null when a word is unknown: we never guess a price.
export function somaliWordsToNumber(text: string | null | undefined): number | null {
  if (!text) return null;
  let total = 0;
  let current = 0;
  let seen = false;
  for (const word of text.toLowerCase().match(/[a-z]+/g) ?? []) {
    if (SKIP.has(word)) continue;
    if (word in UNITS) current += UNITS[word];
    else if (word in TENS) current += TENS[word];
    else if (word === "boqol") current = (current || 1) * 100;
    else if (word === "kun") { total += (current || 1) * 1000; current = 0; }
    else if (["malyuun", "milyan", "milyuun", "malyan"].includes(word)) { total += (current || 1) * 1_000_000; current = 0; }
    else return null;
    seen = true;
  }
  return seen ? total + current : null;
}

// "$25,000" -> 25000. Null if there is no number.
export function figureToNumber(text: string | null | undefined): number | null {
  const digits = (text ?? "").replace(/[^\d.]/g, "");
  const n = Number(digits);
  return digits !== "" && Number.isFinite(n) ? n : null;
}
