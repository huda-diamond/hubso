// Tool: checks in code that the last recorded buyer of the plot is the seller in this contract.
import { tool } from "ai";
import { z } from "zod";
import { checkChainFor, readRecords } from "../records";
import { checkedContract, fieldValue } from "../tool-results";

export const checkChain = tool({
  description:
    "Check the sale chain: is the newest recorded buyer of this plot (in any member office) the seller in this contract? It uses the file number, seller and acquisition that readContract checked, so it needs no input. Returns connected, broken, unclear or no-record, and proofNeeded when the seller says inherited or other but the chain does not connect. Names from other offices are never returned.",

  inputSchema: z.object({}),

  // The office comes from the server (the office the notary chose), never from the model.
  contextSchema: z.object({ office: z.enum(["A", "B"]) }),

  execute: async (_input, { context, messages }) => {
    const contract = checkedContract(messages);
    if (!contract) return { chain: "unclear", askNotary: "readContract did not run first." };
    return checkChainFor(
      await readRecords(),
      fieldValue(contract, "fileNo"),
      fieldValue(contract, "seller"),
      fieldValue(contract, "acquisition"),
      context.office,
    );
  },
});
