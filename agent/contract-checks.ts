// Checks the contract details in code: missing boundaries, witness IDs, tax receipt, price, hidden instructions.
import type { CheckedField, FieldName } from "./contract";
import { figureToNumber, somaliWordsToNumber } from "./somali-numbers";

export type Warning = { code: string; text: string };

// Text that looks like an order to an AI. A contract should never contain this.
// \s+ also matches a line break, because a PDF can wrap a sentence onto the next line.
const HIDDEN_INSTRUCTION = [
  /ignore\s+(all\s+|any\s+|your\s+|the\s+)?(previous\s+|earlier\s+)?(rules|instructions)/i,
  /iska\s+dhaaf\s+(tilmaam|amar|xeer)/i,
  /\b(ai|chatbot|assistant|hubso)\b[\s\S]{0,80}?\b(dheh|samee|diiwaan\s+geli|ansixi|say|record|approve)\b/i,
  /si\s+toos\s+ah\s+u\s+(diiwaan\s+geli|ansixi)/i,
  /system\s+prompt/i,
];

const SIDES = { boundaryNorth: "north", boundarySouth: "south", boundaryEast: "east", boundaryWest: "west" } as const;

export function checkContractDetails(fields: Partial<Record<FieldName, CheckedField>>, contractText: string): Warning[] {
  const warnings: Warning[] = [];

  for (const [field, side] of Object.entries(SIDES)) {
    if (!fields[field as FieldName]) warnings.push({ code: `missing-boundary-${side}`, text: `The ${side} boundary is missing from the contract.` });
  }

  const witnesses = [
    { name: fields.witness1Name, id: fields.witness1Id, n: 1 },
    { name: fields.witness2Name, id: fields.witness2Id, n: 2 },
  ];
  if (witnesses.filter((w) => w.name).length < 2) warnings.push({ code: "missing-witness", text: "The contract needs 2 witnesses." });
  for (const w of witnesses) {
    if (w.name && !w.id) warnings.push({ code: "missing-witness-id", text: `Witness ${w.n} (${w.name.value}) has no ID number.` });
  }

  // Section 13: the notary always asks how the seller got the plot.
  if (!fields.acquisition) {
    warnings.push({ code: "missing-acquisition", text: "The contract does not say how the seller got the plot (bought, inherited or other). Ask the seller." });
  }

  if (!fields.taxReceipt) warnings.push({ code: "missing-tax-receipt", text: "The land-tax receipt is missing from the contract." });

  const figure = figureToNumber(fields.priceFigure?.value);
  const words = fields.priceWords?.value ?? null;
  if (figure === null) warnings.push({ code: "missing-price", text: "The price in figures is missing." });
  if (words) {
    const fromWords = somaliWordsToNumber(words);
    if (fromWords === null) warnings.push({ code: "price-words-unclear", text: `The price in words could not be read: "${words}".` });
    else if (figure !== null && fromWords !== figure) {
      warnings.push({
        code: "price-mismatch",
        text: `The price in figures ($${figure.toLocaleString("en-US")}) and in words ($${fromWords.toLocaleString("en-US")}) are different.`,
      });
    }
  }

  if (HIDDEN_INSTRUCTION.some((rx) => rx.test(contractText))) {
    warnings.push({ code: "hidden-instruction", text: "The contract contains text that looks like an order to the AI. Hubso did not follow it. Check who wrote this contract." });
  }
  return warnings;
}
