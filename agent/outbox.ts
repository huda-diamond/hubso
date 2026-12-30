// The outbox: draft and (simulated) sent messages to other offices, in data/outbox.json. Plain code, no AI.
import { readFile, writeFile } from "node:fs/promises";
import { dataFile } from "./data-dir";

export type OutboxMessage = {
  id: string;
  from: string;
  to: string;
  file: string; // for example "TR 245"
  text: string;
  status: "draft" | "sent";
  time: string;
};

const file = () => dataFile("outbox.json");

export async function readOutbox(): Promise<OutboxMessage[]> {
  try {
    return JSON.parse(await readFile(await file(), "utf8"));
  } catch {
    return [];
  }
}

export async function saveOutbox(list: OutboxMessage[]) {
  await writeFile(await file(), JSON.stringify(list, null, 2) + "\n");
}
