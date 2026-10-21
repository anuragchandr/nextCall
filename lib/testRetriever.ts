import { chunkText } from "./textChunker.ts";
import { generateEmbedding } from "./embeddings.ts";
import { retrieveRelevantChunks } from "./retriever.ts";
import type { EmbeddedChunk } from "./retriever.ts";

async function main() {
  const resumeText = `
    Developed REST APIs using Node.js and Express.
    Implemented JWT authentication and role-based access control.
    Used MongoDB to store application data.
    Built a responsive user interface using React.
    Studied digital electronics and communication systems.
  `;

  const chunks = chunkText(resumeText, "resume", {
    chunkSize: 120,
    overlap: 20,
  });

  console.log("Total chunks:", chunks.length);

  const embeddedChunks: EmbeddedChunk[] = [];

  for (const chunk of chunks) {
    const embedding = await generateEmbedding(chunk.text);

    embeddedChunks.push({
      chunk,
      embedding,
    });
  }

  const results = await retrieveRelevantChunks(
    "Experience developing secure REST APIs and implementing authentication",
    embeddedChunks,
    3
  );

  console.log("\nRetrieved resume evidence:\n");

  for (const result of results) {
    console.log({
      text: result.chunk.text,
      similarity: Number(result.similarity.toFixed(4)),
    });
  }
}

main().catch(console.error);