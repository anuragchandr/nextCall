import { connect } from "@/dbConfig/db-config";
import User from "@/models/userModel";
import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";


export async function GET(req: NextRequest) {
  try {
    
await connect();
    // 1. Get the refresh token from the httpOnly cookie
    const cookieStore = req.cookies;
    const refreshToken = cookieStore.get("refreshToken")?.value;

    if (!refreshToken) {
      return NextResponse.json(
        { message: "No refresh token found" },
        { status: 404 },
      );
    }

    //verify jwt
    const decodedRefreshToken: any = jwt.verify(
      refreshToken,
      process.env.REFRESH_TOKEN_SECRET!,
    );
    // DEBUGGING LOG: Check your terminal!
    console.log("ID from Token:", decodedRefreshToken.id);

    //CHECK USER
    const user = await User.findById(decodedRefreshToken.id);
    if (!user) {
      return NextResponse.json(
        { error: "User no longer exists" },
        { status: 401 },
      );
    }

    //generate new access token
    const newAccessToken = jwt.sign(
      { id: user._id },
      process.env.ACCESS_TOKEN_SECRET!,
      { expiresIn: "1h" },
    );

    return NextResponse.json(
        {
            message: "Token refreshed successfully",
            accessToken: newAccessToken
        }, { status: 200 }
    )

  } catch (err: any) {
    return NextResponse.json(
      { message: "refresh token failed" },
      { status: 500 },
    );
  }
}
