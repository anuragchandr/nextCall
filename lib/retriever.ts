import { generateEmbedding } from "@/lib/embeddings";
import type { TextChunk } from "@/lib/textChunker";

// import { generateEmbedding } from "./embeddings.ts";
// import type { TextChunk } from "./textChunker.ts";


export interface EmbeddedChunk {
  chunk: TextChunk;
  embedding: number[];
}

export interface RetrievedChunk {
  chunk: TextChunk;
  similarity: number;
}

export function cosineSimilarity(
  vectorA: number[],
  vectorB: number[]
): number {
  if (vectorA.length !== vectorB.length || vectorA.length === 0) {
    throw new Error("Vectors must have equal, non-zero dimensions");
  }

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < vectorA.length; i++) {
    dotProduct += vectorA[i] * vectorB[i];
    magnitudeA += vectorA[i] ** 2;
    magnitudeB += vectorB[i] ** 2;
  }

  const denominator = Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB);

  if (denominator === 0) {
    return 0;
  }

  return dotProduct / denominator;
}

export async function retrieveRelevantChunks(
  query: string,
  embeddedChunks: EmbeddedChunk[],
  topK = 5
): Promise<RetrievedChunk[]> {
  if (!query.trim()) {
    throw new Error("Query cannot be empty");
  }

  if (!Number.isInteger(topK) || topK < 1) {
    throw new Error("topK must be a positive integer");
  }

  if (embeddedChunks.length === 0) {
    return [];
  }

  // Convert the job requirement into an embedding.
  const queryEmbedding = await generateEmbedding(query);

  // Rank resume chunks by semantic similarity.
  const rankedChunks = embeddedChunks.map(({ chunk, embedding }) => ({
    chunk,
    similarity: cosineSimilarity(queryEmbedding, embedding),
  }));

  rankedChunks.sort((a, b) => b.similarity - a.similarity);

  return rankedChunks.slice(0, topK);
}