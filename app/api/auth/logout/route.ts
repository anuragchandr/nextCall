// app/api/auth/logout/route.ts
import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/dbConfig/db-config";
import User from "@/models/userModel";
import jwt from "jsonwebtoken";

export async function GET(req: NextRequest) {
  try {
    await connect();

    const cookieStore = req.cookies;
    const refreshToken = cookieStore.get("refreshToken")?.value;

    // 1. (Optional but recommended) Remove token from Database
    if (refreshToken) {
      try {
        const decodedToken: any = jwt.verify(
          refreshToken,
          process.env.REFRESH_TOKEN_SECRET!
        );
        // Find user and remove the refreshToken field using $unset
        await User.findByIdAndUpdate(decodedToken.id, {
          $unset: { refreshToken: 1 },
        });
      } catch (err) {
        // If the token is already expired, jwt.verify throws an error.
        // We can just ignore it, because we are logging out anyway!
      }
    }

    // 2. Create the response
    const response = NextResponse.json(
      { message: "Logout successful", success: true },
      { status: 200 }
    );

    // 3. Delete the cookie by expiring it immediately
    response.cookies.set("refreshToken", "", {
      httpOnly: true,
      expires: new Date(0), // Sets date to 1970, forcing browser to delete it
      path: "/",
    });

    return response;
  } catch (error: any) {
    return NextResponse.json(
      { error: "Something went wrong during logout" },
      { status: 500 }
    );
  }
}