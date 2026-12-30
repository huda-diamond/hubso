// Finds what earlier tools returned in this check, in code. Tools use it so they do not trust the model's copy.
import type { ModelMessage } from "ai";

export function toolsThatRan(messages: ModelMessage[]): Set<string> {
  const names = new Set<string>();
  for (const m of messages) {
    if (m.role !== "tool") continue;
    for (const part of m.content) if (part.type === "tool-result") names.add(part.toolName);
  }
  return names;
}

// The newest result of one tool, or undefined if it did not run.
export function lastToolResult<T>(messages: ModelMessage[], toolName: string): T | undefined {
  let found: T | undefined;
  for (const m of messages) {
    if (m.role !== "tool") continue;
    for (const part of m.content) {
      if (part.type === "tool-result" && part.toolName === toolName && part.output.type === "json") found = part.output.value as T;
    }
  }
  return found;
}

// The fields that readContract checked against the PDF. Every later tool uses these, never the model's copy.
export type CheckedContract = { fields: Partial<Record<string, { value: string; line: string } | null>> };

export function checkedContract(messages: ModelMessage[]) {
  return lastToolResult<CheckedContract>(messages, "readContract");
}

export const fieldValue = (c: CheckedContract | undefined, name: string) => c?.fields[name]?.value ?? null;
