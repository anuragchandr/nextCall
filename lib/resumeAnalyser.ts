import { GoogleGenAI } from "@google/genai";

import { chunkText } from "@/lib/textChunker";
import { generateEmbedding } from "@/lib/embeddings";
import { retrieveRelevantChunks } from "@/lib/retriever";

import type { EmbeddedChunk } from "@/lib/retriever";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is not configured");
}

const ai = new GoogleGenAI({ apiKey });

const GENERATION_MODEL = "gemini-2.5-flash";

export interface ResumeSuggestion {
  requirement: string;
  resumeEvidence: string;
  gap: string;
  suggestion: string;
  priority: "high" | "medium" | "low";
}

export interface ResumeAnalysis {
  overallAssessment: string;
  suggestions: ResumeSuggestion[];
}

export async function analyzeResume(
  resumeText: string,
  jobDescriptionText: string
): Promise<ResumeAnalysis> {
  if (!resumeText.trim()) {
    throw new Error("Resume text cannot be empty");
  }

  if (!jobDescriptionText.trim()) {
    throw new Error("Job description cannot be empty");
  }

  // 1. Split the resume into chunks.
  const resumeChunks = chunkText(resumeText, "resume", {
    chunkSize: 800,
    overlap: 150,
  });

  if (resumeChunks.length === 0) {
    throw new Error("No usable resume text was found");
  }

  // 2. Generate an embedding for every resume chunk.
  const embeddedChunks: EmbeddedChunk[] = [];

  for (const chunk of resumeChunks) {
    const embedding = await generateEmbedding(chunk.text);

    embeddedChunks.push({
      chunk,
      embedding,
    });
  }

  // 3. Retrieve resume evidence relevant to the job description.
  const retrievedChunks = await retrieveRelevantChunks(
    jobDescriptionText,
    embeddedChunks,
    5
  );

  if (retrievedChunks.length === 0) {
    throw new Error("No relevant resume evidence could be retrieved");
  }

  // 4. Prepare the evidence for Gemini.
  const evidence = retrievedChunks
    .map(
      (item, index) =>
        `Evidence ${index + 1}:\n${item.chunk.text}`
    )
    .join("\n\n");

  // 5. Ask Gemini to produce structured suggestions.
  const prompt = `
You are a resume improvement assistant.

Your task is to suggest truthful, targeted improvements to a candidate's
resume for a specific job.

JOB DESCRIPTION:
${jobDescriptionText}

RETRIEVED RESUME EVIDENCE:
${evidence}

RULES:
1. Use the job description to identify important job requirements.
2. Use the retrieved resume evidence to understand the candidate's experience.
3. Do not invent skills, projects, qualifications, experience, or metrics.
4. Do not claim the candidate has experience unless the evidence supports it.
5. If evidence is insufficient, clearly say that the resume does not
   demonstrate the requirement.
6. Suggest specific improvements to existing resume content where possible.
7. If a suggested improvement requires additional facts, ask the candidate
   to provide those facts instead of inventing them.
8. Return suggestions only. Do not generate or rewrite an entire resume.
9. Avoid generic advice that could apply to every resume.
10. Return valid JSON matching the requested structure.

Return this JSON structure:
{
  "overallAssessment": "A concise assessment of the resume against the job.",
  "suggestions": [
    {
      "requirement": "A job requirement",
      "resumeEvidence": "Supporting evidence from the retrieved resume chunks, or a statement that evidence is insufficient.",
      "gap": "What is missing or unclear in the resume.",
      "suggestion": "A concrete, truthful improvement the candidate could make.",
      "priority": "high"
    }
  ]
}

The priority must be "high", "medium", or "low".
Return between 1 and 8 useful suggestions.
Return JSON only.
`;

  const response = await ai.models.generateContent({
    model: GENERATION_MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
    },
  });

  const responseText = response.text;

  if (!responseText) {
    throw new Error("Gemini returned an empty analysis");
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(responseText);
  } catch {
    throw new Error("Gemini returned invalid JSON");
  }

  // 6. Validate the returned structure before using it.
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("overallAssessment" in parsed) ||
    !("suggestions" in parsed) ||
    typeof parsed.overallAssessment !== "string" ||
    !Array.isArray(parsed.suggestions)
  ) {
    throw new Error("Gemini returned an unexpected analysis format");
  }

  const validPriorities = ["high", "medium", "low"];

  for (const suggestion of parsed.suggestions) {
    if (
      typeof suggestion !== "object" ||
      suggestion === null ||
      !("requirement" in suggestion) ||
      !("resumeEvidence" in suggestion) ||
      !("gap" in suggestion) ||
      !("suggestion" in suggestion) ||
      !("priority" in suggestion) ||
      typeof suggestion.requirement !== "string" ||
      typeof suggestion.resumeEvidence !== "string" ||
      typeof suggestion.gap !== "string" ||
      typeof suggestion.suggestion !== "string" ||
      typeof suggestion.priority !== "string" ||
      !validPriorities.includes(suggestion.priority)
    ) {
      throw new Error("Gemini returned an invalid suggestion");
    }
  }

  return parsed as ResumeAnalysis;
}