// Puts the demo data back to the start: the 9 starting records, an empty audit log and an empty outbox.
// Run it with: npm run reset-data
import { copyFile, writeFile } from "node:fs/promises";

await copyFile("test-data/records-start.json", "data/records.json");
await writeFile("data/audit.json", "[]\n");
await writeFile("data/outbox.json", "[]\n");
console.log("data/records.json, data/audit.json and data/outbox.json are back to the start.");
