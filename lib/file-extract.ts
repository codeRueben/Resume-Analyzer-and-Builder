import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export interface ExtractedFileText {
  text: string;
  source: "text-file" | "pdf" | "doc" | "docx" | "image-ocr";
  fileName: string;
}

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

function isImageType(ext: string, mime: string): boolean {
  const imageExtensions = new Set([".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif", ".tiff"]);
  return imageExtensions.has(ext) || mime.startsWith("image/");
}

function cleanExtractedText(raw: string): string {
  return raw.replace(/\r/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

async function extractFromPdf(buffer: Buffer): Promise<string> {
  const pdfModule = await import("pdf-parse");
  const pdfParse =
    typeof pdfModule.default === "function"
      ? pdfModule.default
      : (pdfModule as unknown as (dataBuffer: Buffer) => Promise<{ text: string }>);

  const parsed = await pdfParse(buffer);
  return cleanExtractedText(parsed.text ?? "");
}

async function extractFromDocx(buffer: Buffer): Promise<string> {
  const mammoth = await import("mammoth");
  const parsed = await mammoth.extractRawText({ buffer });
  return cleanExtractedText(parsed.value ?? "");
}

async function extractFromDoc(buffer: Buffer, originalFileName: string): Promise<string> {
  const wordExtractorModule = await import("word-extractor");
  const WordExtractorClass =
    (wordExtractorModule as unknown as { default?: new () => { extract: (filePath: string) => Promise<{ getBody: () => string }> } })
      .default ??
    (wordExtractorModule as unknown as new () => { extract: (filePath: string) => Promise<{ getBody: () => string }> });
  const extractor = new WordExtractorClass();

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "resume-doc-"));
  const safeName = originalFileName.toLowerCase().endsWith(".doc")
    ? originalFileName
    : "uploaded.doc";
  const tempPath = path.join(tempDir, safeName);

  try {
    await fs.writeFile(tempPath, buffer);
    const parsed = await extractor.extract(tempPath);
    return cleanExtractedText(parsed.getBody?.() ?? "");
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

async function extractFromImage(buffer: Buffer): Promise<string> {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng");

  try {
    const result = await worker.recognize(buffer);
    return cleanExtractedText(result.data?.text ?? "");
  } finally {
    await worker.terminate();
  }
}

export async function extractTextFromFile(file: File): Promise<ExtractedFileText> {
  if (file.size <= 0) {
    throw new Error("Uploaded file is empty.");
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("File is too large. Please upload files up to 8MB.");
  }

  const fileName = file.name || "uploaded-file";
  const ext = path.extname(fileName).toLowerCase();
  const mime = file.type.toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());

  if (ext === ".txt" || mime.startsWith("text/")) {
    return {
      text: cleanExtractedText(buffer.toString("utf8")),
      source: "text-file",
      fileName
    };
  }

  if (ext === ".pdf" || mime === "application/pdf") {
    return {
      text: await extractFromPdf(buffer),
      source: "pdf",
      fileName
    };
  }

  if (
    ext === ".docx" ||
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return {
      text: await extractFromDocx(buffer),
      source: "docx",
      fileName
    };
  }

  if (ext === ".doc" || mime === "application/msword") {
    return {
      text: await extractFromDoc(buffer, fileName),
      source: "doc",
      fileName
    };
  }

  if (isImageType(ext, mime)) {
    const ocrText = await extractFromImage(buffer);

    if (!ocrText) {
      throw new Error("Could not extract readable text from the uploaded image.");
    }

    return {
      text: ocrText,
      source: "image-ocr",
      fileName
    };
  }

  throw new Error("Unsupported file type. Upload .txt, .pdf, .docx, or image files.");
}
