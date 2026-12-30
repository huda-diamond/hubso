// Tool: writes the approved sale to data/records.json and the audit log. The notary must approve first.
import { tool } from "ai";
import { z } from "zod";
import { addAudit } from "../audit";
import type { Warning } from "../contract-checks";
import { chainWarnings, checkChainFor, normalizeAcquisition, parseFileNo, readRecords, saveRecord, showFile } from "../records";
import { checkedContract, fieldValue, lastToolResult, toolsThatRan } from "../tool-results";

export const recordSale = tool({
  description:
    "Ask the notary to approve or reject this sale. The app shows the checked contract details. If the notary approves, the sale is written to this office's records with any warnings. It uses the fields that readContract checked, so it needs no input. Call it once, after searchPlot, checkChain and checkContract.",

  inputSchema: z.object({}),

  contextSchema: z.object({ office: z.enum(["A", "B"]), notary: z.string() }),

  // This code runs only after the notary approves (see toolApproval in agent/index.ts).
  // It records the fields that code checked against the PDF, never names the model typed.
  execute: async (_input, { context, messages }) => {
    const contract = checkedContract(messages);
    const v = (name: string) => fieldValue(contract, name);
    const file = parseFileNo(v("fileNo"));
    const seller = v("seller");
    const buyer = v("buyer");
    const base = { office: context.office, notary: context.notary, file: file ? showFile(file) : (v("fileNo") ?? "") };

    // The search and the chain check must have run first, and the key details must be checked. We check it in code.
    const ran = toolsThatRan(messages);
    const notRun = ["readContract", "searchPlot", "checkChain"].filter((name) => !ran.has(name));
    const missing = [!file && "file number", !seller && "seller", !buyer && "buyer"].filter(Boolean);
    if (notRun.length > 0 || missing.length > 0 || !file || !seller || !buyer) {
      const reason = notRun.length > 0 ? `Not recorded: ${notRun.join(", ")} did not run first.` : `Not recorded: ${missing.join(", ")} missing or not found in the PDF.`;
      await addAudit({ ...base, action: "blocked", chain: "not-checked", warnings: [], reason });
      return { recorded: false, reason };
    }

    // Check the chain again in code, with the newest records. The warnings are stored with the decision.
    const chain = checkChainFor(await readRecords(), v("fileNo"), seller, v("acquisition"), context.office);
    const warnings = chainWarnings(chain);
    const details = lastToolResult<{ warnings: Warning[] }>(messages, "checkContract");
    warnings.push(...(details?.warnings ?? []).map((w) => w.code));

    const price = Number((v("priceFigure") ?? "").replace(/[^\d.]/g, ""));
    const record = await saveRecord({
      office: context.office, fileType: file.type, fileNo: file.number, district: v("district") ?? "", seller, buyer,
      acquisition: normalizeAcquisition(v("acquisition")),
      price: Number.isFinite(price) && price > 0 ? price : null,
    });
    await addAudit({ ...base, action: "approved", chain: chain.chain, warnings, reason: "Notary approved." });
    return { recorded: true, ref: record.ref, chain: chain.chain, warnings };
  },
});
