import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import os from "os";
import crypto from "crypto";
import { spawn } from "child_process";

export async function POST(req: NextRequest) {
  let tempInputPath = "";
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    // Limit file size to 25MB for MVP
    if (file.size > 25 * 1024 * 1024) {
      return NextResponse.json({ error: "File size exceeds 25MB limit." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Verify PDF Magic Header
    const headerBytes = new Uint8Array(arrayBuffer.slice(0, 1024));
    const headerText = new TextDecoder("utf-8").decode(headerBytes);
    if (!headerText.includes("%PDF-")) {
      return NextResponse.json({ 
        error: "The uploaded file is not a valid PDF." 
      }, { status: 400 });
    }

    // Proxy to external FastAPI backend if ENHANCER_BACKEND_URL is set (Production/Deployment)
    const backendUrl = process.env.ENHANCER_BACKEND_URL;
    if (backendUrl) {
      console.log(`Forwarding enhancement job to remote backend: ${backendUrl}`);
      try {
        const proxyFormData = new FormData();
        proxyFormData.append("file", new Blob([buffer], { type: "application/pdf" }), file.name || "document.pdf");

        const proxyRes = await fetch(`${backendUrl.replace(/\/$/, "")}/api/enhance`, {
          method: "POST",
          body: proxyFormData,
        });

        if (!proxyRes.ok) {
          const errorText = await proxyRes.text();
          return NextResponse.json({ error: `Remote backend server error: ${errorText}` }, { status: proxyRes.status });
        }

        const proxyData = await proxyRes.json();
        return NextResponse.json(proxyData);
      } catch (proxyError: any) {
        console.error("Proxy enhancement error:", proxyError);
        return NextResponse.json({ error: `Connection to enhancement backend failed: ${proxyError.message}` }, { status: 502 });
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
    await fs.writeFile(tempInputPath, buffer);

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
        stdio: "ignore"
      }
    );

    // Allow Next.js process to continue independently of the child process
    child.unref();

    return NextResponse.json({ jobId, status: "processing" });

  } catch (error) {
    console.error("Enhance Upload API Error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred while starting the enhancement job." },
      { status: 500 }
    );
  }
}
