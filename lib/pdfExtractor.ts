import { extractText } from "unpdf";

export async function extractPdfText(
  pdfBuffer: Buffer
): Promise<string> {
  const { text } = await extractText(
    new Uint8Array(pdfBuffer)
  );

  const extractedText = Array.isArray(text)
    ? text.join("\n")
    : text;

  return extractedText
    .replace(/\s+/g, " ")
    .trim();
}