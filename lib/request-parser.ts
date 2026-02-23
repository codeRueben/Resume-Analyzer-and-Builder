import { extractTextFromFile } from "@/lib/file-extract";
import { TARGET_ROLES, type TargetRole } from "@/lib/types";

export type ResumeInputSource = "text" | "file" | "text+file";

export interface ParsedResumeInput {
  resumeText: string;
  role: TargetRole;
  companyName: string;
  jobDescription: string;
  source: ResumeInputSource;
  fileName?: string;
  fileSource?: string;
}

export class RequestValidationError extends Error {
  public readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "RequestValidationError";
    this.status = status;
  }
}

interface ParseOptions {
  requireJobDescription?: boolean;
}

interface JsonPayload {
  resumeText?: string;
  role?: string;
  companyName?: string;
  jobDescription?: string;
}

const MAX_RESUME_CHARS = 24_000;
const MAX_JOB_DESC_CHARS = 16_000;

function asTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function capTextLength(text: string, maxChars: number): string {
  if (text.length <= maxChars) {
    return text;
  }

  return text.slice(0, maxChars);
}

function ensureRole(rawRole: string): TargetRole {
  if (TARGET_ROLES.includes(rawRole as TargetRole)) {
    return rawRole as TargetRole;
  }

  throw new RequestValidationError("Invalid target role selected.");
}

export async function parseResumeRequest(
  request: Request,
  options: ParseOptions = {}
): Promise<ParsedResumeInput> {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";

  let roleRaw = "";
  let resumeTextInput = "";
  let companyName = "";
  let jobDescription = "";
  let extractedFileText = "";
  let fileName: string | undefined;
  let fileSource: string | undefined;

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    roleRaw = asTrimmedString(formData.get("role"));
    resumeTextInput = asTrimmedString(formData.get("resumeText"));
    companyName = asTrimmedString(formData.get("companyName"));
    jobDescription = asTrimmedString(formData.get("jobDescription"));

    const fileEntry = formData.get("resumeFile");
    if (fileEntry instanceof File && fileEntry.size > 0) {
      let extracted;
      try {
        extracted = await extractTextFromFile(fileEntry);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to read uploaded file.";
        throw new RequestValidationError(message);
      }
      extractedFileText = extracted.text;
      fileName = extracted.fileName;
      fileSource = extracted.source;
    }
  } else if (contentType.includes("application/json") || !contentType) {
    let payload: JsonPayload;

    try {
      payload = (await request.json()) as JsonPayload;
    } catch {
      throw new RequestValidationError("Invalid JSON request body.");
    }

    roleRaw = asTrimmedString(payload.role);
    resumeTextInput = asTrimmedString(payload.resumeText);
    companyName = asTrimmedString(payload.companyName);
    jobDescription = asTrimmedString(payload.jobDescription);
  } else {
    throw new RequestValidationError("Unsupported content type. Use JSON or multipart form data.");
  }

  const role = ensureRole(roleRaw);

  const mergedResumeText = [resumeTextInput, extractedFileText].filter(Boolean).join("\n\n");
  if (!mergedResumeText.trim()) {
    throw new RequestValidationError("Provide resume text or upload a supported file.");
  }

  if (options.requireJobDescription && !jobDescription) {
    throw new RequestValidationError("Job description is required to build a tailored resume.");
  }

  let source: ResumeInputSource = "text";
  if (resumeTextInput && extractedFileText) {
    source = "text+file";
  } else if (extractedFileText) {
    source = "file";
  }

  return {
    resumeText: capTextLength(mergedResumeText, MAX_RESUME_CHARS),
    role,
    companyName: capTextLength(companyName, 120),
    jobDescription: capTextLength(jobDescription, MAX_JOB_DESC_CHARS),
    source,
    fileName,
    fileSource
  };
}
