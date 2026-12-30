// Tool: returns the fields of the uploaded contract, each with the line it came from. Code checks every value against the PDF text.
import { tool } from "ai";
import { z } from "zod";
import { checkFields, FIELDS } from "../contract";

const field = z
  .object({
    value: z.string().nullable().describe("The value exactly as written in the contract. Null if it is missing or you are not sure."),
    line: z.string().nullable().describe("The full line of the contract that the value comes from."),
  })
  .nullable();

const shape = Object.fromEntries(FIELDS.map((name) => [name, field])) as Record<(typeof FIELDS)[number], typeof field>;

export const readContract = tool({
  description:
    "Give the fields you read from the uploaded contract PDF. The tool checks each value against the PDF text in code. A value that is not in the PDF becomes null. Call it once, first.",

  inputSchema: z.object(shape).describe(
    "seller/buyer: full names. fileNo: the plot's file number WITH its type, exactly as written, for example \"TR 245\" or \"File No 310\" (lambarka faylka). district: degmada. acquisition: how the seller got the plot, as written (iibsi = bought, dhaxal = inherited, or other). boundary*: the four xadka lines. priceFigure: price in figures. priceWords: price in words. taxReceipt: land-tax receipt number (rasiidka canshuurta dhulka). witness1/2: name and ID (aqoonsi).",
  ),

  // The PDF text comes from the server, which read it in code. The model cannot change it.
  contextSchema: z.object({ contractText: z.string() }),

  execute: async (input, { context }) => {
    const { fields, missing, notInPdf, notes } = checkFields(context.contractText, input);
    if (notInPdf.length > 0) notes.push(`These values are not in the PDF text, so they are not used: ${notInPdf.join(", ")}. Ask the notary.`);
    // The other tools use these checked fields, not the model's own copy.
    return { fields, missing, notInPdf, notes };
  },
});
