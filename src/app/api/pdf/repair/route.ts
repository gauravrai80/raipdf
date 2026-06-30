import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import path from "path";
import os from "os";
import { PDFDocument } from "pdf-lib";
import { rateLimit } from "@/lib/rate-limit";

const execAsync = promisify(exec);

export async function POST(req: NextRequest) {
  let tempInputPath = "";
  let tempOutputPath = "";

  try {
    // Apply rate limiting (15 requests per minute)
    const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
    if (rateLimit && !rateLimit(ip, 15, 60000)) {
      return NextResponse.json({ error: "Too many requests. Please try again in a minute." }, { status: 429 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Check if the file contains the PDF magic header in the first 1024 bytes
    const headerBytes = new Uint8Array(arrayBuffer.slice(0, 1024));
    const headerText = new TextDecoder("utf-8").decode(headerBytes);
    if (!headerText.includes("%PDF-")) {
      return NextResponse.json({ 
        error: "The uploaded file is not a valid PDF. It may be an HTML page, image, or another file format renamed to .pdf." 
      }, { status: 400 });
    }

    // Create unique temp file paths
    const tmpDir = os.tmpdir();
    const uniqueId = Date.now().toString() + Math.random().toString(36).substring(7);
    tempInputPath = path.join(tmpDir, `input_repair_${uniqueId}.pdf`);
    tempOutputPath = path.join(tmpDir, `output_repair_${uniqueId}.pdf`);

    // Write input file to temp path
    await fs.writeFile(tempInputPath, buffer);

    let repairedBuffer: Buffer | null = null;
    let repairMethod = "qpdf";

    // 1. Try repairing using QPDF
    try {
      const qpdfExe = process.env.QPDF_EXE || "C:\\Program Files\\qpdf 12.3.2\\bin\\qpdf.exe";
      
      try {
        // qpdf input.pdf output.pdf
        await execAsync(`"${qpdfExe}" "${tempInputPath}" "${tempOutputPath}"`);
        repairedBuffer = await fs.readFile(tempOutputPath);
      } catch (qpdfError: any) {
        // Exit code 3 means there were warnings or recoverable errors, but the output file was still written.
        if (qpdfError.code === 3) {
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
