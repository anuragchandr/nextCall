import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { connect } from "@/dbConfig/db-config";
import JobApplication from "@/models/jobApplicationModel";
import { extractPdfText } from "@/lib/pdfExtractor";
import { analyzeResume } from "@/lib/resumeAnalyser";

import { createHash } from "node:crypto";

export const runtime = "nodejs";

const MAX_PDF_SIZE = 10 * 1024 * 1024;
const MAX_JD_TEXT_LENGTH = 50_000;
const ANALYZER_VERSION = "1";

function validateStoredPath(storagePath: string): string {
  const uploadDirectory = path.resolve(
    process.cwd(),
    "storage",
    "uploads"
  );

  const absolutePath = path.resolve(process.cwd(), storagePath);

  if (!absolutePath.startsWith(uploadDirectory + path.sep)) {
    throw new Error("Invalid document storage path.");
  }

  return absolutePath;
}

async function readStoredPdf(storagePath: string): Promise<Buffer> {
  const absolutePath = validateStoredPath(storagePath);
  const buffer = await readFile(absolutePath);

  if (buffer.length > MAX_PDF_SIZE) {
    throw new Error("Stored PDF exceeds the 10 MB limit.");
  }

  if (
    buffer.length < 5 ||
    buffer.subarray(0, 5).toString("ascii") !== "%PDF-"
  ) {
    throw new Error("Stored document is not a valid PDF.");
  }

  return buffer;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Authenticate the user.
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { message: "Authentication required." },
        { status: 401 }
      );
    }

    const secret = process.env.ACCESS_TOKEN_SECRET;

    if (!secret) {
      console.error("ACCESS_TOKEN_SECRET is not configured.");

      return NextResponse.json(
        { message: "Server configuration error." },
        { status: 500 }
      );
    }

    let userId: string;

    try {
      const payload = jwt.verify(
        authorization.slice(7),
        secret
      );

      if (
        typeof payload === "string" ||
        typeof payload.id !== "string"
      ) {
        return NextResponse.json(
          { message: "Invalid authentication token." },
          { status: 401 }
        );
      }

      userId = payload.id;
    } catch {
      return NextResponse.json(
        { message: "Invalid or expired authentication token." },
        { status: 401 }
      );
    }

    // 2. Validate the application ID.
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid application ID." },
        { status: 400 }
      );
    }

    // 3. Verify application ownership.
    await connect();

    const application = await JobApplication.findOne({
      _id: id,
      userId,
    });

    if (!application) {
      return NextResponse.json(
        { message: "Application not found." },
        { status: 404 }
      );
    }

    if (!application.resumeFile?.storagePath) {
      return NextResponse.json(
        { message: "Please upload a resume PDF first." },
        { status: 400 }
      );
    }

    // 4. Check whether a job description exists.
    const jdText = application.jobDescriptionText?.trim() ?? "";
    const jdPdfPath = application.jobDescriptionFile?.storagePath;

    if (!jdText && !jdPdfPath) {
      return NextResponse.json(
        {
          message:
            "Please add a job description or upload a job description PDF.",
        },
        { status: 400 }
      );
    }

    if (jdText.length > MAX_JD_TEXT_LENGTH) {
      return NextResponse.json(
        { message: "Job description text exceeds the 50,000-character limit." },
        { status: 400 }
      );
    }

        // 5. Read and validate the stored PDFs.
    // We read the files to fingerprint their contents, but do not
    // extract text unless we actually need to generate a new analysis.

    const resumeBuffer = await readStoredPdf(
      application.resumeFile.storagePath
    );

    let jdBuffer: Buffer | null = null;

    if (jdPdfPath) {
      jdBuffer = await readStoredPdf(jdPdfPath);
    }

    // 6. Create a fingerprint from the actual document contents.
    // File names and timestamps are deliberately not used:
    // the contents determine whether the analysis is still valid.

    const cacheKey = createHash("sha256")
      .update(ANALYZER_VERSION)
      .update("\0resume\0")
      .update(resumeBuffer)
      .update("\0job-description-text\0")
      .update(jdText)
      .update("\0job-description-pdf\0")
      .update(jdBuffer ?? Buffer.alloc(0))
      .digest("hex");

    // 7. Return the cached analysis when the documents are unchanged.
    const cached = application.resumeAnalysisCache;

    if (
      cached?.cacheKey === cacheKey &&
      cached?.result &&
      !Array.isArray(cached.result) &&
      typeof cached.result === "object" &&
      typeof cached.result.overallAssessment === "string" &&
      Array.isArray(cached.result.suggestions)
    ) {
      return NextResponse.json(
        {
          message: "Cached resume analysis retrieved successfully.",
          cached: true,
          generatedAt: cached.generatedAt,
          application: {
            id: application._id.toString(),
            company: application.company,
            role: application.role,
          },
          analysis: cached.result,
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "private, no-store",
          },
        }
      );
    }

    // 8. Cache miss: extract the resume text.
    const resumeText = await extractPdfText(resumeBuffer);

    if (!resumeText.trim()) {
      return NextResponse.json(
        {
          message:
            "No readable text was found in the resume PDF. If it is a scanned PDF, OCR may be required.",
        },
        { status: 422 }
      );
    }

    // 9. Extract the optional job description PDF.
    let jdPdfText = "";

    if (jdBuffer) {
      jdPdfText = await extractPdfText(jdBuffer);

      if (!jdPdfText.trim() && !jdText) {
        return NextResponse.json(
          {
            message:
              "No readable text was found in the job description PDF. Try a text-based PDF or add the JD as text.",
          },
          { status: 422 }
        );
      }
    }

    // 10. Combine both job description sources.
    const jobDescriptionParts: string[] = [];

    if (jdText) {
      jobDescriptionParts.push(
        `Job description entered by the user:\n${jdText}`
      );
    }

    if (jdPdfText.trim()) {
      jobDescriptionParts.push(
        `Job description extracted from PDF:\n${jdPdfText}`
      );
    }

    const combinedJobDescription = jobDescriptionParts.join("\n\n");

    // 11. Run the existing RAG analyzer.
    const analysis = await analyzeResume(
      resumeText,
      combinedJobDescription
    );

// 12. Save the result in MongoDB for future cache hits.
const generatedAt = new Date();

application.set("resumeAnalysisCache", {
  cacheKey,
  result: analysis,
  generatedAt,
});

console.log(
  "Cache before saving:",
  application.get("resumeAnalysisCache"),
);

await application.save();

const savedApplication = await JobApplication.findById(application._id)
  .select("resumeAnalysisCache")
  .lean();

console.log("Cache read back from MongoDB:", savedApplication);

    // 13. Return the newly generated analysis.
    return NextResponse.json(
      {
        message: "Resume analysis completed successfully.",
        cached: false,
        generatedAt,
        application: {
          id: application._id.toString(),
          company: application.company,
          role: application.role,
        },
        analysis,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return NextResponse.json(
        {
          message:
            "A stored document could not be found. Please upload it again.",
        },
        { status: 404 }
      );
    }

    if (
      error instanceof Error &&
      error.message === "Invalid document storage path."
    ) {
      console.error("Invalid document storage path.");

      return NextResponse.json(
        { message: "Invalid document storage path." },
        { status: 500 }
      );
    }

    console.error("Resume analysis failed:", error);

    return NextResponse.json(
      {
        message:
          "Resume analysis failed. Please try again.",
      },
      { status: 500 }
    );
  }
}