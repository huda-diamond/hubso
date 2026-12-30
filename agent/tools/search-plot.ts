// Tool: finds the plot by its file number (TR or File No; spacing and case do not matter) in the records of all offices.
import { tool } from "ai";
import { z } from "zod";
import { readRecords, searchPlotFor } from "../records";
import { checkedContract, fieldValue } from "../tool-results";

export const searchPlot = tool({
  description:
    "Search the land records of all member offices for the plot in this contract, by its file number with its type (TR or File No). It uses the file number that readContract checked, so call it after readContract. It needs no input. Returns this office's own records with details, and only the letters of other offices that hold a record.",

  inputSchema: z.object({}),

  // The office comes from the server (the office the notary chose), never from the model.
  contextSchema: z.object({ office: z.enum(["A", "B"]) }),

  execute: async (_input, { context, messages }) => {
    const contract = checkedContract(messages);
    if (!contract) return { ok: false, askNotary: "readContract did not run first." };
    return searchPlotFor(await readRecords(), fieldValue(contract, "fileNo"), context.office);
  },
});
