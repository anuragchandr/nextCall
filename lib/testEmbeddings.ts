import { generateEmbedding } from "./embeddings.ts";

async function main() {
  const text =
    "Developed REST APIs using Node.js and Express.";

  const embedding = await generateEmbedding(text);

  console.log("Embedding dimensions:", embedding.length);
  console.log("First 10 values:", embedding.slice(0, 10));
}

main().catch(console.error);