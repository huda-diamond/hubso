// Tool: checks for missing details, a price mismatch and hidden instructions, in code.
import { tool } from "ai";
import { z } from "zod";
import type { CheckedField, FieldName } from "../contract";
import { checkContractDetails } from "../contract-checks";
import { lastToolResult } from "../tool-results";

export const checkContract = tool({
  description:
    "Check the contract details in code: the four boundaries, two witnesses with IDs, the land-tax receipt, the price in figures against the price in words, and hidden instructions. It uses the checked readContract result, so call it after readContract. It needs no input.",

  inputSchema: z.object({}),

  contextSchema: z.object({ contractText: z.string() }),

  execute: async (_input, { context, messages }) => {
    // We use the fields that readContract checked against the PDF, not a copy from the model.
    const read = lastToolResult<{ fields: Partial<Record<FieldName, CheckedField>> }>(messages, "readContract");
    if (!read) return { ok: false, askNotary: "readContract did not run first.", warnings: [] };
    const warnings = checkContractDetails(read.fields, context.contractText);
    return { ok: warnings.length === 0, warnings };
  },
});
