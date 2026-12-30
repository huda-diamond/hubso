// Checks in code that every field the model read really is in the contract text. Unsure means null.
export const FIELDS = [
  "contractRef", "contractDate", "seller", "sellerId", "buyer", "buyerId", "fileNo", "district", "acquisition",
  "boundaryNorth", "boundarySouth", "boundaryEast", "boundaryWest", "priceFigure", "priceWords",
  "taxReceipt", "witness1Name", "witness1Id", "witness2Name", "witness2Id",
] as const;

export type FieldName = (typeof FIELDS)[number];
export type ReadField = { value: string | null; line: string | null };
export type CheckedField = { value: string; line: string } | null;

const clean = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

// Is this text written in the contract? Spaces and capital letters do not matter.
export function inContract(contractText: string, value: string | null | undefined): boolean {
  return !!value && clean(value) !== "" && clean(contractText).includes(clean(value));
}

// Which party heading comes last before this name in the PDF text: the seller's (IIBIYAHA) or the buyer's (IIBSADAHA)?
function partyHeadingBefore(contractText: string, value: string): "seller" | "buyer" | null {
  const text = clean(contractText);
  const at = text.indexOf(clean(value));
  if (at < 0) return null;
  const before = text.slice(0, at);
  const seller = Math.max(before.lastIndexOf("iibiyaha"), before.lastIndexOf("seller"));
  const buyer = Math.max(before.lastIndexOf("iibsadaha"), before.lastIndexOf("buyer"));
  if (seller < 0 && buyer < 0) return null; // the contract has no headings: we cannot tell
  return seller > buyer ? "seller" : "buyer";
}

export function checkFields(contractText: string, read: Partial<Record<FieldName, ReadField | null>>) {
  const lines = contractText.split("\n").map((l) => l.trim()).filter(Boolean);
  const fields = {} as Record<FieldName, CheckedField>;
  const missing: FieldName[] = [];
  const notInPdf: FieldName[] = [];

  for (const name of FIELDS) {
    const value = read[name]?.value?.trim();
    if (!value) {
      fields[name] = null;
      missing.push(name);
    } else if (!inContract(contractText, value)) {
      fields[name] = null; // the model said it read this, but it is not in the PDF text: we do not use it
      notInPdf.push(name);
    } else {
      // The source line is taken from the PDF text by code, so the notary sees where the value came from.
      const given = read[name]?.line ?? "";
      const line = lines.find((l) => clean(l) === clean(given) && clean(l).includes(clean(value)))
        ?? lines.find((l) => clean(l).includes(clean(value)))
        ?? value;
      fields[name] = { value, line };
    }
  }
  // The model can mix up seller and buyer (both lines say "Magaca:"). The headings in the PDF decide, in code.
  const notes: string[] = [];
  const s = fields.seller ? partyHeadingBefore(contractText, fields.seller.value) : null;
  const b = fields.buyer ? partyHeadingBefore(contractText, fields.buyer.value) : null;
  if (s === "buyer" && b === "seller") {
    [fields.seller, fields.buyer] = [fields.buyer, fields.seller];
    notes.push("Seller and buyer were swapped. Code put them back, using the IIBIYAHA / IIBSADAHA headings in the PDF.");
  } else {
    if (s === "buyer") { fields.seller = null; missing.push("seller"); notes.push("The seller name is under the buyer heading. Ask the notary."); }
    if (b === "seller") { fields.buyer = null; missing.push("buyer"); notes.push("The buyer name is under the seller heading. Ask the notary."); }
  }
  return { fields, missing, notInPdf, notes };
}
