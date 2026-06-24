import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import path from "path";
import os from "os";

const execAsync = promisify(exec);

export async function POST(req: NextRequest) {
  let tempInputPath = "";
  let tempOutputPath = "";

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return new NextResponse("No file uploaded", { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    
    // Create temp files
    const tmpDir = os.tmpdir();
    const uniqueId = Date.now().toString() + Math.random().toString(36).substring(7);
    tempInputPath = path.join(tmpDir, `input_${uniqueId}.pdf`);
    tempOutputPath = path.join(tmpDir, `output_${uniqueId}.pdf`);

    await fs.writeFile(tempInputPath, buffer);

    // Try gswin64c first (standard Windows 64-bit ghostscript), fallback to gs (Linux/Mac/Custom Windows path)
    const gsExePath = process.env.GS_EXE || "C:\\Program Files (x86)\\gs\\gs10.07.1\\bin\\gswin32c.exe";
    const gsCommands = [
      `"${gsExePath}" -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=/screen -dNOPAUSE -dQUIET -dBATCH -sOutputFile="${tempOutputPath}" "${tempInputPath}"`,
      `gswin64c -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=/screen -dNOPAUSE -dQUIET -dBATCH -sOutputFile="${tempOutputPath}" "${tempInputPath}"`,
      `gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=/screen -dNOPAUSE -dQUIET -dBATCH -sOutputFile="${tempOutputPath}" "${tempInputPath}"`
    ];

    let success = false;
    let lastError = null;

    for (const cmd of gsCommands) {
      try {
        await execAsync(cmd);
        success = true;
        break;
      } catch (err) {
        lastError = err;
      }
    }

    if (!success) {
      console.error("Ghostscript error:", lastError);
      return new NextResponse("Failed to compress PDF. Ghostscript might not be installed or in the system PATH.", { status: 500 });
    }

    const outputBuffer = await fs.readFile(tempOutputPath);

    return new NextResponse(outputBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="compressed.pdf"`,
      },
    });
  } catch (error) {
    console.error("Compression error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new NextResponse(errorMessage || "Internal server error", { status: 500 });
  } finally {
    // Cleanup
    if (tempInputPath) {
      try { await fs.unlink(tempInputPath); } catch (_) {}
    }
    if (tempOutputPath) {
      try { await fs.unlink(tempOutputPath); } catch (_) {}
    }
  }
}
