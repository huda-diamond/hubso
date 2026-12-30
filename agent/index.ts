// The agent: puts the model, the instructions, the tools and the loop rules together.
import { ToolLoopAgent, isStepCount, type LanguageModel } from "ai";
import { z } from "zod";
import { instructions } from "./instructions";
import { hasServerFallback, model } from "./model";
import { tools } from "./tools";

// The server sends these with every call. The model never chooses them.
export const callOptionsSchema = z.object({
  office: z.enum(["A", "B"]),
  notary: z.string().min(1),
  contractText: z.string(), // the PDF text, read in code by the server
});

export function createHubsoAgent(languageModel: LanguageModel) {
  return new ToolLoopAgent({
    model: languageModel,
    instructions,
    tools,
    callOptionsSchema,

    // Empty on purpose. The real values are set for every request in prepareCall below.
    // If prepareCall did not run, the tools fail instead of using a wrong office.
    toolsContext: {} as never,

    // Model settings: medium effort (set on purpose). The server-side fallback is added only
    // on models that have it (not Claude Haiku 5.5).
    providerOptions: {
      anthropic: hasServerFallback ? { effort: "medium", fallbacks: "default" } : { effort: "medium" },
    },

    // The loop rule: stop after 10 steps at most. It also stops when the model answers without a tool.
    stopWhen: isStepCount(10),

    // The action rule: these tools wait until the notary says yes.
    toolApproval: {
      sendMessage: "user-approval",
      recordSale: "user-approval",
    },

    // Before every call: tell the model which office it works for, and give each tool its server-side context.
    prepareCall: ({ options, ...settings }) => ({
      ...settings,
      instructions: [
        instructions,
        `You work for Office ${options.office}. The notary is ${options.notary}. Today is ${new Date().toDateString()}.`,
      ].join("\n\n"),
      toolsContext: {
        readContract: { contractText: options.contractText },
        searchPlot: { office: options.office },
        checkChain: { office: options.office },
        checkContract: { contractText: options.contractText },
        draftMessage: { office: options.office, notary: options.notary },
        sendMessage: { office: options.office, notary: options.notary },
        recordSale: { office: options.office, notary: options.notary },
      },
    }),
  });
}

export const hubsoAgent = createHubsoAgent(model);
