export interface TextChunk {
  id: number;
  text: string;
  source: "resume" | "jobDescription";
}

interface ChunkOptions {
  chunkSize?: number;
  overlap?: number;
}

export function chunkText(
  text: string,
  source: TextChunk["source"],
  options: ChunkOptions = {}
): TextChunk[] {
  const chunkSize = options.chunkSize ?? 800;
  const overlap = options.overlap ?? 150;

  if (chunkSize <= 0) {
    throw new Error("chunkSize must be greater than zero");
  }

  if (overlap < 0 || overlap >= chunkSize) {
    throw new Error("overlap must be non-negative and smaller than chunkSize");
  }

  const normalizedText = text
    .replace(/\s+/g, " ")
    .trim();

  if (!normalizedText) {
    return [];
  }

  const chunks: TextChunk[] = [];
  let start = 0;
  let id = 0;

  while (start < normalizedText.length) {
    let end = Math.min(start + chunkSize, normalizedText.length);

    // Prefer ending at a word boundary.
    if (end < normalizedText.length) {
      const boundary = normalizedText.lastIndexOf(" ", end);

      if (boundary > start) {
        end = boundary;
      }
    }

    const chunk = normalizedText.slice(start, end).trim();

    if (chunk) {
      chunks.push({
        id: id++,
        text: chunk,
        source,
      });
    }

    if (end >= normalizedText.length) {
      break;
    }

    start = end - overlap;
  }

  return chunks;
}

