import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    message: "Auth callback endpoint is ready to be configured.",
  });
}

export async function POST() {
  return NextResponse.json(
    {
      ok: false,
      message: "Auth callback handling has not been implemented yet.",
    },
    { status: 501 },
  );
}
