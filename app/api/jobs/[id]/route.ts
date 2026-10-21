import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import { connect } from "@/dbConfig/db-config";
import JobApplication from "@/models/jobApplicationModel";

import { deleteStoredFile } from "@/lib/localFileStorage";

const ALLOWED_STATUSES = [
  "Applied",
  "Interview",
  "Offer",
  "Rejected",
] as const;

type ApplicationStatus = (typeof ALLOWED_STATUSES)[number];

type TokenPayload = jwt.JwtPayload & {
  id: string;
};

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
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

    const token = authorization.slice(7);
    const secret = process.env.ACCESS_TOKEN_SECRET;

    if (!secret) {
      console.error("ACCESS_TOKEN_SECRET is not configured.");

      return NextResponse.json(
        { message: "Server configuration error." },
        { status: 500 }
      );
    }

    let decoded: TokenPayload;

    try {
      const verified = jwt.verify(token, secret);

      if (
        typeof verified === "string" ||
        typeof verified.id !== "string"
      ) {
        return NextResponse.json(
          { message: "Invalid access token." },
          { status: 401 }
        );
      }

      decoded = verified as TokenPayload;
    } catch {
      return NextResponse.json(
        { message: "Invalid or expired access token." },
        { status: 401 }
      );
    }

    // 2. Validate the application ID.
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid application ID." },
        { status: 400 }
      );
    }

    // 3. Parse and validate the request body.
    let body: Record<string, unknown>;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const allowedFields = new Set([
      "company",
      "role",
      "status",
      "applicationDate",
      "interviewDate",
      "followUpDate",
      "jobType",
      "jobDescriptionText",
    ]);

    const suppliedFields = Object.keys(body);

    if (
      suppliedFields.length === 0 ||
      suppliedFields.some((field) => !allowedFields.has(field))
    ) {
      return NextResponse.json(
        { message: "No valid update fields were provided." },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {};

    if ("company" in body) {
      if (
        typeof body.company !== "string" ||
        !body.company.trim() ||
        body.company.trim().length > 150
      ) {
        return NextResponse.json(
          { message: "Company must be between 1 and 150 characters." },
          { status: 400 }
        );
      }

      updates.company = body.company.trim();
    }

    if ("role" in body) {
      if (
        typeof body.role !== "string" ||
        !body.role.trim() ||
        body.role.trim().length > 150
      ) {
        return NextResponse.json(
          { message: "Role must be between 1 and 150 characters." },
          { status: 400 }
        );
      }

      updates.role = body.role.trim();
    }

    if ("status" in body) {
      if (
        typeof body.status !== "string" ||
        !ALLOWED_STATUSES.includes(body.status as ApplicationStatus)
      ) {
        return NextResponse.json(
          { message: "Invalid application status." },
          { status: 400 }
        );
      }

      updates.status = body.status;
    }

    if ("applicationDate" in body) {
      if (typeof body.applicationDate !== "string") {
        return NextResponse.json(
          { message: "Application date must be a date string." },
          { status: 400 }
        );
      }

      const date = new Date(body.applicationDate);

      if (Number.isNaN(date.getTime())) {
        return NextResponse.json(
          { message: "Invalid application date." },
          { status: 400 }
        );
      }

      updates.applicationDate = date;
    }

    if ("interviewDate" in body) {
      if (body.interviewDate === "") {
        updates.interviewDate = null;
      } else if (typeof body.interviewDate === "string") {
        const date = new Date(body.interviewDate);

        if (Number.isNaN(date.getTime())) {
          return NextResponse.json(
            { message: "Invalid interview date." },
            { status: 400 }
          );
        }

        updates.interviewDate = date;
      } else {
        return NextResponse.json(
          { message: "Interview date must be a date string or empty." },
          { status: 400 }
        );
      }
    }

    if ("followUpDate" in body) {
      if (body.followUpDate === "") {
        updates.followUpDate = null;
      } else if (typeof body.followUpDate === "string") {
        const date = new Date(body.followUpDate);

        if (Number.isNaN(date.getTime())) {
          return NextResponse.json(
            { message: "Invalid follow-up date." },
            { status: 400 }
          );
        }

        updates.followUpDate = date;
      } else {
        return NextResponse.json(
          { message: "Follow-up date must be a date string or empty." },
          { status: 400 }
        );
      }
    }

    if ("jobType" in body) {
      const allowedJobTypes = [
        "Full-time",
        "Part-time",
        "Internship",
        "Contract",
        "Other",
      ];

      if (
        typeof body.jobType !== "string" ||
        !allowedJobTypes.includes(body.jobType)
      ) {
        return NextResponse.json(
          { message: "Invalid job type." },
          { status: 400 }
        );
      }

      updates.jobType = body.jobType;
    }

    if ("jobDescriptionText" in body) {
      if (
        typeof body.jobDescriptionText !== "string" ||
        body.jobDescriptionText.length > 50_000
      ) {
        return NextResponse.json(
          { message: "Job description text must be 50,000 characters or fewer." },
          { status: 400 }
        );
      }

      updates.jobDescriptionText = body.jobDescriptionText.trim();
    }

    // 4. Connect to MongoDB.
    await connect();

    // 5. Update only an application owned by this user.
    const application = await JobApplication.findOneAndUpdate(
      {
        _id: id,
        userId: decoded.id,
      },
      {
        $set: updates,
      },
      {
        new: true,
        runValidators: true,
      }
    ).lean();

    if (!application) {
      return NextResponse.json(
        { message: "Job application not found." },
        { status: 404 }
      );
    }

    // 6. Return the updated application.
    return NextResponse.json(
      {
        message: "Application updated successfully.",
        application: {
          ...application,
          id: String(application._id),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Update application failed:", error);

    return NextResponse.json(
      { message: "Failed to update application." },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    // 1. Authenticate the user.
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { message: "Authentication required." },
        { status: 401 },
      );
    }

    const token = authorization.slice(7);
    const secret = process.env.ACCESS_TOKEN_SECRET;

    if (!secret) {
      console.error("ACCESS_TOKEN_SECRET is not configured.");

      return NextResponse.json(
        { message: "Server configuration error." },
        { status: 500 },
      );
    }

    let decoded: { id: string };

    try {
      const payload = jwt.verify(token, secret);

      if (
        typeof payload === "string" ||
        typeof payload.id !== "string"
      ) {
        return NextResponse.json(
          { message: "Invalid authentication token." },
          { status: 401 },
        );
      }

      decoded = { id: payload.id };
    } catch {
      return NextResponse.json(
        { message: "Invalid or expired authentication token." },
        { status: 401 },
      );
    }

    // 2. Validate the application ID.
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid application ID." },
        { status: 400 },
      );
    }

    // 3. Connect to MongoDB.
    await connect();

    // 4. Fetch only an application owned by this user.
    const application = await JobApplication.findOne({
      _id: id,
      userId: decoded.id,
    }).lean();

    if (!application) {
      return NextResponse.json(
        { message: "Application not found." },
        { status: 404 },
      );
    }

    // 5. Return application data without internal file paths.
    return NextResponse.json({
      application: {
        id: String(application._id),
        company: application.company,
        role: application.role,
        status: application.status,
        applicationDate: application.applicationDate,
        interviewDate: application.interviewDate ?? null,
        followUpDate: application.followUpDate ?? null,
        jobType: application.jobType ?? "Other",
        jobDescriptionText: application.jobDescriptionText ?? "",
        resumeFile: application.resumeFile
          ? {
              originalName: application.resumeFile.originalName,
              mimeType: application.resumeFile.mimeType,
              sizeBytes: application.resumeFile.sizeBytes,
              uploadedAt: application.resumeFile.uploadedAt,
            }
          : null,
        jobDescriptionFile: application.jobDescriptionFile
          ? {
              originalName:
                application.jobDescriptionFile.originalName,
              mimeType: application.jobDescriptionFile.mimeType,
              sizeBytes: application.jobDescriptionFile.sizeBytes,
              uploadedAt: application.jobDescriptionFile.uploadedAt,
            }
          : null,
        createdAt: application.createdAt,
        updatedAt: application.updatedAt,
      },
    });
  } catch (error) {
    console.error("Failed to fetch job application:", error);

    return NextResponse.json(
      { message: "Failed to fetch application details." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    // 1. Authenticate the user
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { message: "Authentication required." },
        { status: 401 },
      );
    }

    const token = authorization.slice(7);
    const secret = process.env.ACCESS_TOKEN_SECRET;

    if (!secret) {
      return NextResponse.json(
        { message: "Server configuration error." },
        { status: 500 },
      );
    }

    let userId: string;

    try {
      const payload = jwt.verify(token, secret);

      if (typeof payload === "string" || typeof payload.id !== "string") {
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

    // 2. Validate the application ID
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid application ID." },
        { status: 400 },
      );
    }

    // 3. Find an application belonging to this user
    await connect();

    const application = await JobApplication.findOne({
      _id: id,
      userId,
    });

    if (!application) {
      return NextResponse.json(
        { message: "Application not found." },
        { status: 404 },
      );
    }

    // 4. Delete stored PDFs
    const filesToDelete = [
      application.resumeFile?.storagePath,
      application.jobDescriptionFile?.storagePath,
    ].filter((filePath): filePath is string => Boolean(filePath));

    for (const filePath of filesToDelete) {
      try {
        await deleteStoredFile(filePath);
      } catch (error) {
        console.error("Failed to delete application document:", error);

        return NextResponse.json(
          {
            message:
              "Could not delete the application's files. The application was not deleted.",
          },
          { status: 500 },
        );
      }
    }

    // 5. Delete the application from MongoDB
    await JobApplication.deleteOne({
      _id: id,
      userId,
    });

    return NextResponse.json({
      message: "Application deleted successfully.",
    });
  } catch (error) {
    console.error("Failed to delete application:", error);

    return NextResponse.json(
      { message: "Failed to delete application." },
      { status: 500 },
    );
  }
}