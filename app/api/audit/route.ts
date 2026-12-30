// The audit API: returns the audit log of ONE office, newest first. Another office's entries are never sent.
import { type NextRequest } from "next/server";
import { readAudit } from "@/agent/audit";

export async function GET(request: NextRequest) {
  const office = request.nextUrl.searchParams.get("office");
  if (office !== "A" && office !== "B") return Response.json([]);
  const log = await readAudit();
  return Response.json(log.filter((entry) => entry.office === office).reverse());
}
