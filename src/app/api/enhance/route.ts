import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import os from "os";
import crypto from "crypto";
import { spawn } from "child_process";
import { rateLimitPublicRequest } from "@/lib/rate-limit";
import { enhancePdfInputSchema, validateFormData } from "@/lib/validation";
import { genericJsonError } from "@/lib/api-errors";
import { readValidatedUpload } from "@/lib/upload-security";

export async function POST(req: NextRequest) {
  let tempInputPath = "";
  try {
    const limitedResponse = rateLimitPublicRequest(req);
    if (limitedResponse) {
      return limitedResponse;
    }

    const formData = await req.formData();
    const validatedInput = validateFormData(formData, enhancePdfInputSchema);
    if (!validatedInput.success) {
      return validatedInput.response;
    }
    const { file } = validatedInput.data;

    const upload = await readValidatedUpload(file, "pdf");
    if (!upload.success) {
      return upload.response;
    }
    const buffer = upload.buffer;

    // Proxy to external FastAPI backend if ENHANCER_BACKEND_URL is set (Production/Deployment)
    const backendUrl = process.env.ENHANCER_BACKEND_URL;
    if (backendUrl) {
      console.log(`Forwarding enhancement job to remote backend: ${backendUrl}`);
      try {
        const proxyFormData = new FormData();
        proxyFormData.append("file", new Blob([new Uint8Array(buffer)], { type: "application/pdf" }), file.name || "document.pdf");

        const proxyRes = await fetch(`${backendUrl.replace(/\/$/, "")}/api/enhance`, {
          method: "POST",
          body: proxyFormData,
        });

        if (!proxyRes.ok) {
          const errorText = await proxyRes.text();
          console.error("Remote enhancement backend error:", proxyRes.status, errorText);
          return genericJsonError("Enhancement service is temporarily unavailable. Please try again later.", 502);
        }

        const proxyData = await proxyRes.json();
        return NextResponse.json(proxyData);
      } catch (proxyError: unknown) {
        console.error("Proxy enhancement error:", proxyError);
        return genericJsonError("Enhancement service is temporarily unavailable. Please try again later.", 502);
      }
    }

    // Define paths
    const jobsDir = path.join(os.tmpdir(), "pdf_enhance_jobs");
    await fs.mkdir(jobsDir, { recursive: true });

    const jobId = crypto.randomUUID();
    tempInputPath = path.join(jobsDir, `${jobId}_input.pdf`);
    const tempOutputPath = path.join(jobsDir, `${jobId}_output.pdf`);
    const statusPath = path.join(jobsDir, `${jobId}.json`);

    // Write input PDF to disk
    await fs.writeFile(tempInputPath, buffer, { mode: 0o600 });

    // Initialize status file
    const initialStatus = {
      jobId,
      status: "processing",
      progress: 0,
      totalPages: 0,
      currentPage: 0,
      fileName: file.name || "document.pdf",
      originalPreview: "",
      enhancedPreview: "",
      createdAt: new Date().toISOString(),
      error: null
    };
    await fs.writeFile(statusPath, JSON.stringify(initialStatus, null, 2));

    // Resolve python executable path: prioritize virtual environment if exists
    let pythonPath = "python";
    const venvPythonPath = path.join(process.cwd(), "venv", "Scripts", "python.exe");
    try {
      await fs.access(venvPythonPath);
      pythonPath = venvPythonPath;
    } catch {
      // Venv Python not found, fallback to system python
    }

    // Open log file descriptor for redirecting stdout/stderr
    const logPath = path.join(jobsDir, `${jobId}.log`);
    const logFileHandle = await fs.open(logPath, "a");
    const logFd = logFileHandle.fd;

    // Spawn background script
    const scriptPath = path.join(process.cwd(), "backend", "enhance_cli.py");
    const child = spawn(
      pythonPath,
      [
        scriptPath,
        "--job-id", jobId,
        "--input", tempInputPath,
        "--output", tempOutputPath,
        "--jobs-dir", jobsDir
      ],
      {
        detached: true,
        stdio: ["ignore", logFd, logFd]
      }
    );

    // Allow Next.js process to continue independently of the child process
    child.unref();
    await logFileHandle.close();

    return NextResponse.json({ jobId, status: "processing" });

  } catch (error) {
    console.error("Enhance Upload API Error:", error);
    return genericJsonError("Failed to start enhancement. Please try again.", 500);
  }
}
