import { NextRequest, NextResponse } from "next/server";
import CloudConvert from "cloudconvert";
import fs from "fs";
import os from "os";
import path from "path";

export async function POST(req: NextRequest) {
  let tempFilePath = "";
  
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return new NextResponse("No file uploaded", { status: 400 });
    }

    if (!process.env.CLOUDCONVERT_API_KEY) {
      return new NextResponse("CloudConvert API key is missing. Please add it to your .env file.", { status: 500 });
    }

    const useSandbox = process.env.CLOUDCONVERT_SANDBOX === "true";
    const cloudConvert = new CloudConvert(process.env.CLOUDCONVERT_API_KEY, useSandbox);
    const buffer = Buffer.from(await file.arrayBuffer());
    
    // Create a temporary file to upload (CloudConvert SDK needs a real file stream to determine file size)
    tempFilePath = path.join(os.tmpdir(), `upload-${Date.now()}-${file.name || "document.pdf"}`);
    fs.writeFileSync(tempFilePath, buffer);
    
    // Create a CloudConvert Job
    const job = await cloudConvert.jobs.create({
      tasks: {
        'import-my-file': {
          operation: 'import/upload'
        },
        'convert-my-file': {
          operation: 'convert',
          input: 'import-my-file',
          output_format: 'pptx',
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
    await cloudConvert.tasks.upload(uploadTask, readStream as any, file.name || "document.pdf");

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

    const outputName = file.name.replace(/\.[^/.]+$/, "") + ".pptx";

    return new NextResponse(resultBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "Content-Disposition": `attachment; filename="${outputName}"`,
      },
    });
  } catch (error) {
    console.error("PDF to PPT conversion error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    if (errorMessage.includes("Payment Required") || errorMessage.includes("402")) {
      return new NextResponse("CloudConvert daily limit reached. Please upgrade your plan or try again tomorrow.", { status: 402 });
    }
    if (errorMessage.includes("Unauthorized") || errorMessage.includes("401")) {
      return new NextResponse("Invalid CloudConvert API key. Please check your .env configuration.", { status: 401 });
    }
    
    return new NextResponse(errorMessage || "Failed to convert document.", { status: 500 });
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
