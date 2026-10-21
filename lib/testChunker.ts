import { chunkText } from "./textChunker.ts";

const resumeText = `
Developed REST APIs using Node.js and Express.
Implemented JWT authentication and role-based access control.
Optimized MongoDB queries to improve application performance.
`;

const chunks = chunkText(resumeText, "resume", {
  chunkSize: 80,
  overlap: 20,
});

console.log(JSON.stringify(chunks, null, 2));