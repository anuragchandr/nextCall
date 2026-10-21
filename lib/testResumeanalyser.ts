import { analyzeResume } from "./resumeAnalyser.ts";

async function main() {
  const resumeText = `
    SKILLS
    JavaScript, TypeScript, React, Node.js, Express, MongoDB.

    PROJECT: Job Tracking Application
    Developed REST APIs using Node.js and Express.
    Implemented JWT authentication and role-based access control.
    Used MongoDB to store application data.
    Built a responsive user interface using React.

    EDUCATION
    Bachelor of Technology in Electronics and Communication Engineering.
  `;

  const jobDescriptionText = `
    We are looking for a software developer with experience in:
    - Developing REST APIs.
    - Implementing secure authentication.
    - Working with databases.
    - Building scalable backend applications.
  `;

  const analysis = await analyzeResume(
    resumeText,
    jobDescriptionText
  );

  console.log(JSON.stringify(analysis, null, 2));
}

main().catch((error) => {
  console.error("Resume analysis failed:", error);
  process.exitCode = 1;
});