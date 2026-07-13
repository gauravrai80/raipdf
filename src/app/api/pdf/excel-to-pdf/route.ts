import { NextRequest, NextResponse } from "next/server";
import CloudConvert from "cloudconvert";
import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import { rateLimitPublicRequest } from "@/lib/rate-limit";
import { excelToPdfInputSchema, validateFormData } from "@/lib/validation";
import { conversionFailed, conversionServiceUnavailable } from "@/lib/api-errors";
import { readValidatedUpload } from "@/lib/upload-security";

export async function POST(req: NextRequest) {
  let tempFilePath = "";
  
  try {
    const limitedResponse = rateLimitPublicRequest(req);
    if (limitedResponse) {
      return limitedResponse;
    }

    const formData = await req.formData();
    const validatedInput = validateFormData(formData, excelToPdfInputSchema);
    if (!validatedInput.success) {
      return validatedInput.response;
    }
    const { file } = validatedInput.data;

    if (!process.env.CLOUDCONVERT_API_KEY) {
      console.error("Excel to PDF conversion unavailable: missing CloudConvert API key.");
      return conversionServiceUnavailable();
    }

    const useSandbox = process.env.CLOUDCONVERT_SANDBOX === "true";
    const cloudConvert = new CloudConvert(process.env.CLOUDCONVERT_API_KEY, useSandbox);
    const upload = await readValidatedUpload(file, "spreadsheet");
    if (!upload.success) {
      return upload.response;
    }
    const buffer = upload.buffer;
    
    // Create a temporary file to upload (CloudConvert SDK needs a real file stream to determine file size)
    tempFilePath = path.join(os.tmpdir(), `upload-${crypto.randomUUID()}${path.extname(file.name).toLowerCase()}`);
    fs.writeFileSync(tempFilePath, buffer, { mode: 0o600 });
    
    // Create a CloudConvert Job
    const job = await cloudConvert.jobs.create({
      tasks: {
        'import-my-file': {
          operation: 'import/upload'
        },
        'convert-my-file': {
          operation: 'convert',
          input: 'import-my-file',
          output_format: 'pdf',
        },
        'export-my-file': {
          operation: 'export/url',
          input: 'convert-my-file'
        }
      }
    });

    // Upload the file
    const uploadTask = job.tasks.find(task => task.name === 'import-my-file');
    if (!uploadTask) throw new Error("Upload task not created");
    
    const readStream = fs.createReadStream(tempFilePath);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await cloudConvert.tasks.upload(uploadTask, readStream as any, file.name || "spreadsheet.xlsx");

    // Wait for the job to complete
    const completedJob = await cloudConvert.jobs.wait(job.id);
    
    // Get the exported file URL
    const exportTask = completedJob.tasks.find(task => task.name === 'export-my-file');
    if (!exportTask || !exportTask.result || !exportTask.result.files || exportTask.result.files.length === 0) {
      throw new Error("Export failed or no files returned");
    }

    const fileUrl = exportTask.result.files[0].url as string;
    
    // Download the resulting file to send back to client
    const resultResponse = await fetch(fileUrl);
    if (!resultResponse.ok) throw new Error("Failed to download converted file from CloudConvert");
    
    const resultBuffer = await resultResponse.arrayBuffer();

    const outputName = file.name.replace(/\.[^/.]+$/, "") + ".pdf";

    return new NextResponse(resultBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${outputName}"`,
      },
    });
  } catch (error) {
    console.error("Excel to PDF conversion error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    if (errorMessage.includes("Payment Required") || errorMessage.includes("402")) {
      return conversionServiceUnavailable();
    }
    if (errorMessage.includes("Unauthorized") || errorMessage.includes("401")) {
      return conversionServiceUnavailable();
    }
    
    return conversionFailed();
  } finally {
    // Clean up temp file
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
      } catch (e) {
        console.error("Failed to delete temp file:", e);
      }
    }
  }
}
