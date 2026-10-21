import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";

import { connect } from "@/dbConfig/db-config";
import JobApplication from "@/models/jobApplicationModel";

export async function POST(request: NextRequest) {
  try {
    // 1. Read the access token from the Authorization header.
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      return NextResponse.json(
        { error: "Access token is missing" },
        { status: 401 }
      );
    }

    // 2. Verify the JWT.
    const secret = process.env.ACCESS_TOKEN_SECRET;

    if (!secret) {
      console.error("ACCESS_TOKEN_SECRET is not configured");

      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      );
    }

    let decoded: jwt.JwtPayload;

    try {
      const result = jwt.verify(token, secret);

      if (
        typeof result === "string" ||
        typeof result.id !== "string"
      ) {
        return NextResponse.json(
          { error: "Invalid access token" },
          { status: 401 }
        );
      }

      decoded = result;
    } catch {
      return NextResponse.json(
        { error: "Invalid or expired access token" },
        { status: 401 }
      );
    }

    // 3. Parse and validate the request body.
    const body = await request.json();

    const company =
      typeof body.company === "string" ? body.company.trim() : "";

    const role =
      typeof body.role === "string" ? body.role.trim() : "";

    const jobDescriptionText =
      typeof body.jobDescriptionText === "string"
        ? body.jobDescriptionText.trim()
        : "";

    const allowedStatuses = [
      "Applied",
      "Interview",
      "Offer",
      "Rejected",
    ];

    const allowedJobTypes = [
      "Full-time",
      "Part-time",
      "Internship",
      "Contract",
      "Other",
    ];

    const status =
      body.status === undefined ? "Applied" : body.status;

    const applicationDateValue =
      typeof body.applicationDate === "string"
        ? body.applicationDate.trim()
        : "";

    const parseOptionalDate = (value: unknown) => {
      if (typeof value !== "string") {
        return null;
      }

      const trimmed = value.trim();

      if (!trimmed) {
        return null;
      }

      const date = new Date(trimmed);

      if (Number.isNaN(date.getTime())) {
        throw new Error("Invalid date value");
      }

      return date;
    };

    if (!company || !role) {
      return NextResponse.json(
        { error: "Company and role are required" },
        { status: 400 }
      );
    }

    if (!applicationDateValue) {
      return NextResponse.json(
        { error: "Application date is required" },
        { status: 400 }
      );
    }

    if (company.length > 150 || role.length > 150) {
      return NextResponse.json(
        { error: "Company or role exceeds the maximum length" },
        { status: 400 }
      );
    }

    if (
      typeof status !== "string" ||
      !allowedStatuses.includes(status)
    ) {
      return NextResponse.json(
        { error: "Invalid application status" },
        { status: 400 }
      );
    }

    const applicationDate = new Date(applicationDateValue);

    if (Number.isNaN(applicationDate.getTime())) {
      return NextResponse.json(
        { error: "Application date is invalid" },
        { status: 400 }
      );
    }

    const jobType =
      typeof body.jobType === "string" && allowedJobTypes.includes(body.jobType)
        ? body.jobType
        : "Other";

    let interviewDate: Date | null = null;
    let followUpDate: Date | null = null;

    try {
      interviewDate = parseOptionalDate(body.interviewDate);
      followUpDate = parseOptionalDate(body.followUpDate);
    } catch {
      return NextResponse.json(
        { error: "Interview or follow-up date is invalid" },
        { status: 400 }
      );
    }

    if (jobDescriptionText.length > 50000) {
      return NextResponse.json(
        { error: "Job description is too long" },
        { status: 400 }
      );
    }

    // 4. Connect to MongoDB.
    await connect();

    // 5. Save the application under the authenticated user.
    const application = await JobApplication.create({
      userId: decoded.id,
      company,
      role,
      status,
      applicationDate,
      interviewDate,
      followUpDate,
      jobType,
      jobDescriptionText,
    });

    // 6. Return the saved application.
    return NextResponse.json(
      {
        message: "Job application created successfully",
        application,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create job application failed:", error);

    return NextResponse.json(
      { error: "Failed to create job application" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Verify the access token.
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const token = authorization.slice(7).trim();
    const secret = process.env.ACCESS_TOKEN_SECRET;

    if (!secret) {
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      );
    }

    let decoded: jwt.JwtPayload;

    try {
      const result = jwt.verify(token, secret);

      if (
        typeof result === "string" ||
        typeof result.id !== "string"
      ) {
        return NextResponse.json(
          { error: "Invalid access token" },
          { status: 401 }
        );
      }

      decoded = result;
    } catch {
      return NextResponse.json(
        { error: "Invalid or expired access token" },
        { status: 401 }
      );
    }

    // Connect to MongoDB.
    await connect();

    // Return only this user's applications.
    const applications = await JobApplication.find({
      userId: decoded.id,
    })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      { applications },
      { status: 200 }
    );
  } catch (error) {
    console.error("Fetch job applications failed:", error);

    return NextResponse.json(
      { error: "Failed to fetch job applications" },
      { status: 500 }
    );
  }
}