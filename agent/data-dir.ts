// Where the JSON data files live. Plain code, no AI.
// On the laptop: ./data (as before). On Vercel the app folder is read-only, so each file is copied once to /tmp
// and read and written there. /tmp is temporary: Vercel can clear it when it restarts the server,
// and then the data starts again from the files in ./data. This only changes WHERE files are saved, never a check.
import { access, copyFile, mkdir } from "node:fs/promises";
import path from "node:path";

const TMP = "/tmp/hubso-data";

export async function dataFile(name: string): Promise<string> {
  const source = path.join(process.cwd(), "data", name);
  if (!process.env.VERCEL) return source;
  const target = path.join(TMP, name);
  try {
    await access(target);
  } catch {
    await mkdir(TMP, { recursive: true });
    await copyFile(source, target);
  }
  return target;
}
