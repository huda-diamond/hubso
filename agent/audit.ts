// The audit log: every decision of the notary is written to data/audit.json. Plain code, no AI.
import { readFile, writeFile } from "node:fs/promises";
import { dataFile } from "./data-dir";

export type AuditEntry = {
  action: "approved" | "rejected" | "message-sent" | "message-rejected" | "blocked";
  office: string;
  notary: string;
  file: string; // the plot's file number, for example "TR 245"
  chain: string; // connected, broken, unclear or no-record
  warnings: string[];
  reason: string;
  time: string;
  approvalId?: string; // so the same decision is never written twice
};

const file = () => dataFile("audit.json");

export async function readAudit(): Promise<AuditEntry[]> {
  return JSON.parse(await readFile(await file(), "utf8"));
}

export async function addAudit(entry: Omit<AuditEntry, "time">): Promise<AuditEntry | null> {
  const log = await readAudit();
  if (entry.approvalId && log.some((e) => e.approvalId === entry.approvalId)) return null;
  const full = { ...entry, time: new Date().toISOString() };
  log.push(full);
  await writeFile(await file(), JSON.stringify(log, null, 2) + "\n");
  return full;
}
