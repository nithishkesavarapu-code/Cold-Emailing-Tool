import { NextResponse } from "next/server";
import { extractProfileFromText } from "@/lib/cv-parser";
import { CandidateProfile } from "@/types/outreach";

async function extractTextFromPdfBuffer(buffer: ArrayBuffer): Promise<string> {
  const { extractText } = await import("unpdf");
  const result = await extractText(new Uint8Array(buffer), { mergePages: true });
  return Array.isArray(result.text) ? result.text.join("\n") : result.text;
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";
    let rawText = "";
    let fileName: string | undefined;
    let existing: Partial<CandidateProfile> | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      const metaRaw = formData.get("existing");

      if (typeof metaRaw === "string" && metaRaw.trim()) {
        try {
          existing = JSON.parse(metaRaw) as Partial<CandidateProfile>;
        } catch {
          // ignore invalid existing metadata
        }
      }

      if (file instanceof File) {
        fileName = file.name;
        const lower = file.name.toLowerCase();
        const bytes = await file.arrayBuffer();

        if (lower.endsWith(".pdf") || file.type === "application/pdf") {
          rawText = await extractTextFromPdfBuffer(bytes);
        } else {
          rawText = new TextDecoder("utf-8").decode(bytes);
        }
      } else {
        const textField = formData.get("text");
        if (typeof textField === "string") {
          rawText = textField;
        }
      }
    } else {
      const body = (await request.json()) as {
        text?: string;
        fileName?: string;
        existing?: Partial<CandidateProfile>;
      };
      rawText = body.text || "";
      fileName = body.fileName;
      existing = body.existing;
    }

    if (!rawText.trim() && !existing?.outsideWorkAnswer) {
      return NextResponse.json(
        { error: "Please upload a PDF/TXT resume or paste your background details." },
        { status: 400 }
      );
    }

    const extracted = extractProfileFromText(rawText, {
      ...existing,
      resumeFileName: fileName || existing?.resumeFileName,
    });

    return NextResponse.json({
      candidate: extracted,
      extractedChars: rawText.length,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `Could not parse CV: ${error.message}`
            : "Failed to parse CV",
      },
      { status: 500 }
    );
  }
}
