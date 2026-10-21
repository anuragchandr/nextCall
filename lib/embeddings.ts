import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is not configured");
}

const ai = new GoogleGenAI({ apiKey });

const EMBEDDING_MODEL = "gemini-embedding-001";

export async function generateEmbedding(
  text: string
): Promise<number[]> {
  const input = text.trim();

  if (!input) {
    throw new Error("Cannot generate an embedding for empty text");
  }

  const response = await ai.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: input,
  });

  const values = response.embeddings?.[0]?.values;

  if (!values?.length) {
    throw new Error("Gemini returned an empty embedding");
  }

  return values;
}