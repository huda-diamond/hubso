// Reads the text layer of a typed PDF in code (no AI). Tools use it to check what the model says it read.
import { extractText, getDocumentProxy } from "unpdf";

// A PDF from the browser arrives as a data URL: "data:application/pdf;base64,....".
export function bytesFromDataUrl(dataUrl: string): Uint8Array {
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  return new Uint8Array(Buffer.from(base64, "base64"));
}

export async function pdfText(bytes: Uint8Array): Promise<string> {
  // The PDF reader uses up the bytes it gets, so we give it a copy. The caller can still send the original.
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  if (pdf.numPages > 10) throw new Error("This PDF has more than 10 pages. Hubso checks one contract at a time.");
  const { text } = await extractText(pdf, { mergePages: true });
  return text;
}
