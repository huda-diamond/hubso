// Tool: drafts a message to the other office, with no names and no prices. Code writes the text.
import { tool } from "ai";
import { z } from "zod";
import { readOutbox, saveOutbox } from "../outbox";
import { findPlot, readRecords, showFile } from "../records";
import { checkedContract, fieldValue } from "../tool-results";

export const draftMessage = tool({
  description:
    "Draft a message to the other office that holds the newest record of this plot, asking them to confirm. The text is written by code and never holds names or prices. Use it when checkChain is broken or unclear. It uses the checked file number, so it needs no input.",

  inputSchema: z.object({}),

  contextSchema: z.object({ office: z.enum(["A", "B"]), notary: z.string() }),

  execute: async (_input, { context, messages }) => {
    // Which other office holds the newest record? Code decides, not the model.
    const { file, matches } = findPlot(await readRecords(), fieldValue(checkedContract(messages), "fileNo"));
    const newest = [...matches].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
    if (!file || !newest || newest.office === context.office) {
      return { draftId: null, reason: "No other office holds the newest record of this plot, so there is nobody to ask." };
    }

    // Only the file number and the offices. Never a client name or a price.
    const shown = showFile(file);
    const text =
      `To Office ${newest.office}: Office ${context.office} is checking a land sale (${shown}) before signing. ` +
      `Your records hold the last recorded sale of this plot. Please tell us if the plot has changed hands since then by sale, inheritance or gift. ` +
      `No names or prices are shared. Thank you. - ${context.notary}, Office ${context.office}`;

    const outbox = await readOutbox();
    const draft = {
      id: `MSG-${outbox.length + 1}`, from: context.office, to: newest.office, file: shown, text,
      status: "draft" as const, time: new Date().toISOString(),
    };
    outbox.push(draft);
    await saveOutbox(outbox);
    return { draftId: draft.id, to: `Office ${draft.to}`, text };
  },
});
