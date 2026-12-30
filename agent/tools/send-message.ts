// Tool: sends a drafted message (simulated: it is only marked as sent). The notary must approve first.
import { tool } from "ai";
import { z } from "zod";
import { addAudit } from "../audit";
import { readOutbox, saveOutbox } from "../outbox";

export const sendMessage = tool({
  description:
    "Send a message that draftMessage wrote, by its draftId. The app first shows the text to the notary, who approves or rejects. Sending is simulated in this demo.",

  inputSchema: z.object({
    draftId: z.string().describe('The draftId from draftMessage, for example "MSG-1".'),
  }),

  contextSchema: z.object({ office: z.enum(["A", "B"]), notary: z.string() }),

  // This code runs only after the notary approves (see toolApproval in agent/index.ts).
  // It sends the text that code wrote. The model cannot change the text.
  execute: async ({ draftId }, { context }) => {
    const outbox = await readOutbox();
    const draft = outbox.find((m) => m.id === draftId && m.from === context.office);
    if (!draft) return { sent: false, reason: `There is no draft ${draftId} from this office.` };
    if (draft.status === "sent") return { sent: false, reason: `${draftId} was already sent.` };

    draft.status = "sent";
    draft.time = new Date().toISOString();
    await saveOutbox(outbox);
    await addAudit({
      action: "message-sent", office: context.office, notary: context.notary, file: draft.file,
      chain: "-", warnings: [], reason: `Message sent to Office ${draft.to} (simulated)`,
    });
    return { sent: true, simulated: true, to: `Office ${draft.to}`, draftId };
  },
});
