import { NextResponse } from "next/server";
import { extractPdfText } from "@/lib/pdfExtractor";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: "PDF file is required" },
        { status: 400 }
      );
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json(
        { message: "Only PDF files are allowed" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const extractedText = await extractPdfText(buffer);

    if (!extractedText) {
      return NextResponse.json(
        { message: "No text could be extracted from this PDF" },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      characterCount: extractedText.length,
      extractedText,
    });
  } catch (error) {
    console.error("PDF extraction error:", error);

    return NextResponse.json(
      { message: "Failed to extract PDF text" },
      { status: 500 }
    );
  }
}