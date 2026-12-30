// The check API: reads the PDF text in code, writes a "No" to the audit log, runs the agent and streams the reply.
import { createAgentUIStreamResponse, type UIMessage } from "ai";
import { z } from "zod";
import { hubsoAgent } from "@/agent";
import { logRejections } from "@/agent/decisions";
import { bytesFromDataUrl, pdfText } from "@/agent/pdf-text";

const bodySchema = z.object({
  messages: z.array(z.custom<UIMessage>()),
  office: z.enum(["A", "B"]), // chosen on the screen. Demo only: this is not a real login.
  notary: z.string().trim().min(1),
});

const fail = (text: string, status = 400) => new Response(text, { status });

export async function POST(request: Request) {
  // Stop early with a clear message when .env.local is not filled in.
  if (!process.env.ANTHROPIC_API_KEY) {
    return fail("ANTHROPIC_API_KEY is empty. Fill it in .env.local, then stop npm run dev and start it again.", 500);
  }

  const body = bodySchema.safeParse(await request.json());
  if (!body.success) return fail("Choose the office and write the notary's name first.");
  const { messages, office, notary } = body.data;

  // The contract is the PDF in the first message of the notary.
  const pdf = messages.find((m) => m.role === "user")?.parts.find((p) => p.type === "file" && p.mediaType === "application/pdf");
  if (!pdf || pdf.type !== "file") return fail("Upload the contract as a PDF file.");

  // Read the text of the PDF in code. The tools check the model's answers against this text.
  let contractText = "";
  try {
    contractText = await pdfText(bytesFromDataUrl(pdf.url));
  } catch (error) {
    return fail(`Hubso could not read this PDF: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (contractText.trim() === "") return fail("This PDF has no text (it may be a scan). Hubso reads typed PDFs only.");

  // A rejected tool never runs, so the server writes the notary's "No" to the audit log here.
  await logRejections(messages, office, notary);

  // Plan B (section 9): with PDF_MODE=text in .env.local, the model gets the PDF text instead of the PDF file.
  const uiMessages: UIMessage[] =
    process.env.PDF_MODE === "text"
      ? messages.map((m) => ({
          ...m,
          parts: m.parts.map((p) =>
            p.type === "file" && p.mediaType === "application/pdf"
              ? { type: "text" as const, text: `<contract>\n${contractText}\n</contract>` }
              : p,
          ),
        }))
      : messages;

  return createAgentUIStreamResponse({
    agent: hubsoAgent,
    uiMessages,
    options: { office, notary, contractText },
    // Show the real error text on the screen. This is fine because the app runs on my laptop only.
    onError: (error) => (error instanceof Error ? error.message : String(error)),
  });
}
