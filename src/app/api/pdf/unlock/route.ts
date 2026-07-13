import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import os from "os";
import { rateLimitPublicRequest } from "@/lib/rate-limit";
import { runQpdf } from "@/lib/qpdf";
import { passwordPdfInputSchema, validateFormData } from "@/lib/validation";
import { readValidatedUpload } from "@/lib/upload-security";

export async function POST(req: NextRequest) {
  try {
    const limitedResponse = rateLimitPublicRequest(req);
    if (limitedResponse) {
      return limitedResponse;
    }

    const formData = await req.formData();
    const validatedInput = validateFormData(formData, passwordPdfInputSchema);
    if (!validatedInput.success) {
      return validatedInput.response;
    }
    const { file, password } = validatedInput.data;

    const upload = await readValidatedUpload(file, "pdf");
    if (!upload.success) {
      return upload.response;
    }
    const buffer = upload.buffer;

    // Create temp files
    const tmpDir = os.tmpdir();
    const inputPath = path.join(tmpDir, `input_${Date.now()}.pdf`);
    const outputPath = path.join(tmpDir, `output_${Date.now()}.pdf`);

    await fs.writeFile(inputPath, buffer, { mode: 0o600 });

    try {
      await runQpdf([`--password=${password}`, "--decrypt", inputPath, outputPath]);
      
      const unlockedBuffer = await fs.readFile(outputPath);
      
      return new NextResponse(unlockedBuffer, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${file.name.replace(".pdf", "_unlocked.pdf")}"`,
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
