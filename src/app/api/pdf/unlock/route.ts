import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import path from "path";
import os from "os";
import qpdf from "node-qpdf";

// Ensure qpdf uses the absolute path on this system to prevent ENOENT
qpdf.command = process.env.QPDF_EXE || "C:\\Program Files\\qpdf 12.3.2\\bin\\qpdf.exe";
import { rateLimit } from "@/lib/rate-limit";

const execAsync = promisify(exec);

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
    if (!rateLimit(ip, 10, 60000)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const password = formData.get("password") as string;

    if (!file || !password) {
      return NextResponse.json({ error: "Missing file or password" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Create temp files
    const tmpDir = os.tmpdir();
    const inputPath = path.join(tmpDir, `input_${Date.now()}.pdf`);
    const outputPath = path.join(tmpDir, `output_${Date.now()}.pdf`);

    await fs.writeFile(inputPath, buffer);

    try {
      // Use QPDF to decrypt the PDF
      const qpdfExe = process.env.QPDF_EXE || "C:\\Program Files\\qpdf 12.3.2\\bin\\qpdf.exe";
      await execAsync(`"${qpdfExe}" --password="${password}" --decrypt "${inputPath}" "${outputPath}"`);
      
      const unlockedBuffer = await fs.readFile(outputPath);
      
      return new NextResponse(unlockedBuffer, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${file.name.replace(".pdf", "_unlocked.pdf")}"`,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          'Authorization': `Bearer ${(process.env as any).ILOVEPDF_TOKEN || ''}`
        },
      });
    } catch (execError: unknown) {
      if (execError instanceof Error && execError.message && execError.message.includes("invalid password")) {
        return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
      }
      throw execError;
    } finally {
      // Cleanup temp files
      await fs.unlink(inputPath).catch(() => {});
      await fs.unlink(outputPath).catch(() => {});
    }
  } catch (error) {
    console.error("Unlock API Error:", error);
    return NextResponse.json(
      { error: "Failed to unlock PDF" },
      { status: 500 }
    );
  }
}
