import { NextRequest, NextResponse } from "next/server";
import qpdf from "node-qpdf";

// Ensure qpdf uses the absolute path on this system to prevent ENOENT
qpdf.command = process.env.QPDF_EXE || "C:\\Program Files\\qpdf 12.3.2\\bin\\qpdf.exe";
import fs from "fs/promises";
import path from "path";
import os from "os";

export async function POST(req: NextRequest) {
  let tempInputPath = "";
  let tempOutputPath = "";

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const password = formData.get("password") as string;

    if (!file || !password) {
      return new NextResponse("Missing file or password", { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    
    const tmpDir = os.tmpdir();
    const uniqueId = Date.now().toString() + Math.random().toString(36).substring(7);
    tempInputPath = path.join(tmpDir, `input_prot_${uniqueId}.pdf`);
    tempOutputPath = path.join(tmpDir, `output_prot_${uniqueId}.pdf`);

    await fs.writeFile(tempInputPath, buffer);

    const options = {
      keyLength: 256,
      password: password,
      outputFile: tempOutputPath,
    };

    // encrypt requires the input file, options, and returns a promise if not provided a callback
    await new Promise<void>((resolve, reject) => {
      qpdf.encrypt(tempInputPath, options, (err: Error | null) => {
        if (err) return reject(err);
        resolve();
      });
    });

    const outputBuffer = await fs.readFile(tempOutputPath);

    return new NextResponse(outputBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="protected.pdf"`,
      },
    });
  } catch (error) {
    console.error("PDF protect error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new NextResponse(errorMessage || "Failed to protect document. Ensure QPDF is installed.", { status: 500 });
  } finally {
    if (tempInputPath) {
      try { await fs.unlink(tempInputPath); } catch (_) {}
    }
    if (tempOutputPath) {
      try { await fs.unlink(tempOutputPath); } catch (_) {}
    }
  }
}
