import { NextResponse } from "next/server";
import { analyzeResumeWithProvider } from "@/lib/openai";
import { parseResumeRequest, RequestValidationError } from "@/lib/request-parser";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const parsedInput = await parseResumeRequest(request);
    const { analysis, provider } = await analyzeResumeWithProvider({
      resumeText: parsedInput.resumeText,
      role: parsedInput.role,
      companyName: parsedInput.companyName,
      jobDescription: parsedInput.jobDescription
    });

    return NextResponse.json({
      analysis,
      provider,
      source: parsedInput.source,
      fileName: parsedInput.fileName,
      fileSource: parsedInput.fileSource
    });
  } catch (error) {
    if (error instanceof RequestValidationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }

    const statusCode =
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      typeof (error as { status?: number }).status === "number"
        ? (error as { status: number }).status
        : 500;

    const message =
      error instanceof Error
        ? error.message
        : "Failed to analyze resume. Check your AI provider settings and try again.";

    console.error("Resume analysis failed:", error);

    return NextResponse.json(
      { error: message },
      { status: statusCode >= 400 && statusCode <= 599 ? statusCode : 500 }
    );
  }
}
