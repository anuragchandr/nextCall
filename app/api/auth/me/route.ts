import { connect } from "@/dbConfig/db-config";
import User from "@/models/userModel";
import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";

connect();

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7)
      : null;

    if (!token) {
      return NextResponse.json(
        { error: "Missing authentication token." },
        { status: 401 },
      );
    }

    const decodedToken = jwt.verify(
      token,
      process.env.ACCESS_TOKEN_SECRET!,
    ) as { id: string };

    const user = await User.findById(decodedToken.id).select(
      "fullName email isPro",
    );

    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json({
      user: {
        id: user._id.toString(),
        fullName: user.fullName,
        email: user.email,
        isPro: Boolean(user.isPro),
      },
    });
  } catch (error) {
    console.error("Failed to load authenticated user:", error);

    return NextResponse.json(
      { error: "Invalid or expired token." },
      { status: 401 },
    );
  }
}
