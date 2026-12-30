// The list of all tools the agent can use.
import { checkChain } from "./check-chain";
import { checkContract } from "./check-contract";
import { draftMessage } from "./draft-message";
import { readContract } from "./read-contract";
import { recordSale } from "./record-sale";
import { searchPlot } from "./search-plot";
import { sendMessage } from "./send-message";

// The names on the left are the names the model sees.
export const tools = {
  readContract,
  searchPlot,
  checkChain,
  checkContract,
  draftMessage,
  sendMessage,
  recordSale,
};
