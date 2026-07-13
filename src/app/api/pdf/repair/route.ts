import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import os from "os";
import { PDFDocument } from "pdf-lib";
import { rateLimitPublicRequest } from "@/lib/rate-limit";
import { runQpdf } from "@/lib/qpdf";
import { pdfFileInputSchema, validateFormData } from "@/lib/validation";
import { readValidatedUpload } from "@/lib/upload-security";

export async function POST(req: NextRequest) {
  let tempInputPath = "";
  let tempOutputPath = "";

  try {
    const limitedResponse = rateLimitPublicRequest(req);
    if (limitedResponse) {
      return limitedResponse;
    }

    const formData = await req.formData();
    const validatedInput = validateFormData(formData, pdfFileInputSchema);
    if (!validatedInput.success) {
      return validatedInput.response;
    }
    const { file } = validatedInput.data;

    const upload = await readValidatedUpload(file, "pdf");
    if (!upload.success) {
      return upload.response;
    }
    const buffer = upload.buffer;

    // Create unique temp file paths
    const tmpDir = os.tmpdir();
    const uniqueId = Date.now().toString() + Math.random().toString(36).substring(7);
    tempInputPath = path.join(tmpDir, `input_repair_${uniqueId}.pdf`);
    tempOutputPath = path.join(tmpDir, `output_repair_${uniqueId}.pdf`);

    // Write input file to temp path
    await fs.writeFile(tempInputPath, buffer, { mode: 0o600 });

    let repairedBuffer: Buffer | null = null;
    let repairMethod = "qpdf";

    // 1. Try repairing using QPDF
    try {
      try {
        await runQpdf([tempInputPath, tempOutputPath]);
        repairedBuffer = await fs.readFile(tempOutputPath);
      } catch (qpdfError: unknown) {
        // Exit code 3 means there were warnings or recoverable errors, but the output file was still written.
        const exitCode =
          typeof qpdfError === "object" && qpdfError && "code" in qpdfError
            ? qpdfError.code
            : undefined;

        if (exitCode === 3) {
          try {
            repairedBuffer = await fs.readFile(tempOutputPath);
          } catch (readErr) {
            console.error("Failed to read qpdf output even with warning code 3:", readErr);
          }
        }
        
        if (!repairedBuffer) {
          throw qpdfError;
        }
      }
    } catch (qpdfError) {
      console.warn("QPDF repair failed, trying pdf-lib fallback:", qpdfError);
      
      // 2. Fallback: Try parsing and re-saving using pdf-lib
      try {
        const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
        
        // Re-saving strips orphaned objects, fixes incorrect offsets, and recreates the XREF table
        const pdfLibBytes = await pdfDoc.save({ useObjectStreams: true });
        repairedBuffer = Buffer.from(pdfLibBytes);
        repairMethod = "pdf-lib";
      } catch (pdfLibError) {
        console.error("pdf-lib fallback repair failed:", pdfLibError);
        return NextResponse.json(
          { error: "This PDF is severely damaged and could not be repaired." },
          { status: 500 }
        );
      }
    }

    if (!repairedBuffer) {
      return NextResponse.json(
        { error: "Failed to generate repaired PDF." },
        { status: 500 }
      );
    }

    // Return the repaired PDF file
    return new NextResponse(new Uint8Array(repairedBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${file.name.replace(".pdf", "_repaired.pdf")}"`,
        "X-Repair-Method": repairMethod,
      },
    });

  } catch (error) {
    console.error("PDF Repair API Error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred while repairing the PDF." },
      { status: 500 }
    );
  } finally {
    // Cleanup temporary files
    if (tempInputPath) {
      try { await fs.unlink(tempInputPath); } catch {}
    }
    if (tempOutputPath) {
      try { await fs.unlink(tempOutputPath); } catch {}
    }
  }
}
