import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import os from "os";
import { rateLimitPublicRequest } from "@/lib/rate-limit";
import { runQpdf } from "@/lib/qpdf";
import { passwordPdfInputSchema, validateFormData } from "@/lib/validation";
import { genericTextError } from "@/lib/api-errors";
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
    
    const tmpDir = os.tmpdir();
    const uniqueId = Date.now().toString() + Math.random().toString(36).substring(7);
    tempInputPath = path.join(tmpDir, `input_prot_${uniqueId}.pdf`);
    tempOutputPath = path.join(tmpDir, `output_prot_${uniqueId}.pdf`);

    await fs.writeFile(tempInputPath, buffer, { mode: 0o600 });

    await runQpdf([
      "--encrypt",
      password,
      password,
      "256",
      "--",
      tempInputPath,
      tempOutputPath,
    ]);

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
    return genericTextError("Failed to protect PDF. Please try again.", 500);
  } finally {
    if (tempInputPath) {
      try { await fs.unlink(tempInputPath); } catch {}
    }
    if (tempOutputPath) {
      try { await fs.unlink(tempOutputPath); } catch {}
    }
  }
}
