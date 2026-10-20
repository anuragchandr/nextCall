import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { connect } from "@/dbConfig/db-config";
import JobApplication from "@/models/jobApplicationModel";
import {
  savePdf,
  deleteStoredFile,
} from "@/lib/localFileStorage";

import { readFile } from "node:fs/promises";
import path from "node:path";
import mongoose from "mongoose";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_JD_TEXT_LENGTH = 50_000;


export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    // Authenticate the user.
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { message: "Authentication required." },
        { status: 401 },
      );
    }

    const secret = process.env.ACCESS_TOKEN_SECRET;

    if (!secret) {
      return NextResponse.json(
        { message: "Server configuration error." },
        { status: 500 },
      );
    }

    let userId: string;

    try {
      const payload = jwt.verify(authorization.slice(7), secret);

      if (
        typeof payload === "string" ||
        typeof payload.id !== "string"
      ) {
        return NextResponse.json(
          { message: "Invalid authentication token." },
          { status: 401 },
        );
      }

      userId = payload.id;
    } catch {
      return NextResponse.json(
        { message: "Invalid or expired authentication token." },
        { status: 401 },
      );
    }

    // Validate the application ID.
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid application ID." },
        { status: 400 },
      );
    }

    const type = request.nextUrl.searchParams.get("type");
    const download = request.nextUrl.searchParams.get("download") === "1";

    if (type !== "resume" && type !== "jd") {
      return NextResponse.json(
        { message: "Document type must be resume or jd." },
        { status: 400 },
      );
    }

    await connect();

    // Only allow access to documents belonging to this user.
    const application = await JobApplication.findOne({
      _id: id,
      userId,
    }).lean();

    if (!application) {
      return NextResponse.json(
        { message: "Application not found." },
        { status: 404 },
      );
    }

    const document =
      type === "resume"
        ? application.resumeFile
        : application.jobDescriptionFile;

    if (!document?.storagePath) {
      return NextResponse.json(
        { message: "This document has not been uploaded." },
        { status: 404 },
      );
    }

    // Prevent paths outside the application's upload directory.
    const uploadDirectory = path.resolve(
      process.cwd(),
      "storage",
      "uploads",
    );

    const absolutePath = path.resolve(
      process.cwd(),
      document.storagePath,
    );

    if (!absolutePath.startsWith(uploadDirectory + path.sep)) {
      console.error("Invalid document storage path.");

      return NextResponse.json(
        { message: "Invalid document storage path." },
        { status: 500 },
      );
    }

    const buffer = await readFile(absolutePath);

    // Verify the file is actually a PDF.
    if (
      buffer.length < 5 ||
      buffer.subarray(0, 5).toString("ascii") !== "%PDF-"
    ) {
      return NextResponse.json(
        { message: "The stored file is not a valid PDF." },
        { status: 415 },
      );
    }

    const filename = path
      .basename(document.originalName || `${type}.pdf`)
      .replace(/[^a-zA-Z0-9._-]/g, "_");

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
        "Content-Length": String(buffer.length),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return NextResponse.json(
        { message: "The document file could not be found on the server." },
        { status: 404 },
      );
    }

    console.error("Failed to serve application document:", error);

    return NextResponse.json(
      { message: "Failed to open document." },
      { status: 500 },
    );
  }
}


function isPdf(buffer: Buffer) {
  return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
}

async function readPdf(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0) {
    return null;
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Each PDF must be 10 MB or smaller.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  if (!isPdf(buffer)) {
    throw new Error("Only valid PDF files are accepted.");
  }

  return {
    buffer,
    originalName: file.name,
  };
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const newlySavedPaths: string[] = [];

  let databaseSaved = false;
  try {
    // 1. Authenticate the user.
    const authorization = request.headers.get("authorization");
    const token = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : null;
    if (!token) {
      return NextResponse.json(
        { message: "Authentication required." },
        { status: 401 },
      );
    }

    const secret = process.env.ACCESS_TOKEN_SECRET;

    if (!secret) {
      throw new Error("ACCESS_TOKEN_SECRET is not configured.");
    }

    let decoded: jwt.JwtPayload;

    try {
      const verified = jwt.verify(token, secret);

      if (typeof verified === "string" || typeof verified.id !== "string") {
        return NextResponse.json(
          { message: "Invalid access token." },
          { status: 401 },
        );
      }

      decoded = verified;
    } catch {
      return NextResponse.json(
        { message: "Invalid or expired access token." },
        { status: 401 },
      );
    }

    // 2. Find the application and verify ownership.
    const { id } = await params;

    await connect();

    const application = await JobApplication.findOne({
      _id: id,
      userId: decoded.id,
    });

    if (!application) {
      return NextResponse.json(
        { message: "Job application not found." },
        { status: 404 },
      );
    }

    // 3. Read multipart/form-data.
    const formData = await request.formData();

    const resumeInput = await readPdf(formData.get("resumePdf"));
    const jdPdfInput = await readPdf(formData.get("jdPdf"));

    const jdTextInput = formData.get("jdText");

    if (jdTextInput !== null && typeof jdTextInput !== "string") {
      return NextResponse.json(
        { message: "Invalid job description text." },
        { status: 400 },
      );
    }

    const jdText =
      typeof jdTextInput === "string" ? jdTextInput.trim() : undefined;

    if (jdText && jdText.length > MAX_JD_TEXT_LENGTH) {
      return NextResponse.json(
        { message: "Job description text must be 50,000 characters or fewer." },
        { status: 400 },
      );
    }

    // A resume is mandatory for a new application document record.
    // Existing applications may upload only a JD later.
    if (!application.resumeFile?.storagePath && !resumeInput) {
      return NextResponse.json(
        { message: "Please upload a resume PDF." },
        { status: 400 },
      );
    }

    // 4. Save the resume PDF, if supplied.
    let newResumeMetadata = null;

    if (resumeInput) {
      newResumeMetadata = await savePdf(
        resumeInput.buffer,
        resumeInput.originalName,
      );

      newlySavedPaths.push(newResumeMetadata.storagePath);
    }

    // 5. Save the optional JD PDF.
    let newJdMetadata = null;

    if (jdPdfInput) {
      newJdMetadata = await savePdf(jdPdfInput.buffer, jdPdfInput.originalName);

      newlySavedPaths.push(newJdMetadata.storagePath);
    }

    // 6. Update the MongoDB record.
    const oldResumePath = application.resumeFile?.storagePath;
    const oldJdPath = application.jobDescriptionFile?.storagePath;

    if (newResumeMetadata) {
      application.resumeFile = newResumeMetadata;
    }

    if (newJdMetadata) {
      application.jobDescriptionFile = newJdMetadata;
    }

    if (jdText !== undefined) {
      application.jobDescriptionText = jdText;
    }

    await application.save();
    databaseSaved = true;

    // Delete replaced files only after MongoDB saves successfully.
    if (
      newResumeMetadata &&
      oldResumePath &&
      oldResumePath !== newResumeMetadata.storagePath
    ) {
      await deleteStoredFile(oldResumePath);
    }

    if (
      newJdMetadata &&
      oldJdPath &&
      oldJdPath !== newJdMetadata.storagePath
    ) {
      await deleteStoredFile(oldJdPath);
    }

    return NextResponse.json(
      {
        message: "Documents saved successfully.",
        application: {
          id: application._id,
          company: application.company,
          role: application.role,
          hasResume: Boolean(application.resumeFile?.storagePath),
          hasJdPdf: Boolean(application.jobDescriptionFile?.storagePath),
          hasJdText: Boolean(application.jobDescriptionText?.trim()),
        },
      },
      { status: 200 },
    );
  } catch (error) {
    // Remove files created by this request if processing failed.
    await Promise.all(
      newlySavedPaths.map((filePath) => deleteStoredFile(filePath)),
    ).catch(() => undefined);

    if (!databaseSaved) {
      await Promise.all(
        newlySavedPaths.map((filePath) => deleteStoredFile(filePath)),
      ).catch(() => undefined);
    }
    if (error instanceof Error) {
      const clientErrors = [
        "Each PDF must be 10 MB or smaller.",
        "Only valid PDF files are accepted.",
        "Please upload a resume PDF.",
      ];

      if (
        clientErrors.includes(error.message) ||
        error.message.startsWith("No readable text")
      ) {
        return NextResponse.json({ message: error.message }, { status: 400 });
      }
    }

    console.error("Document upload failed:", error);

    return NextResponse.json(
      { message: "Failed to save documents." },
      { status: 500 },
    );
  }
}
