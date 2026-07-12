import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import os from "os";
import crypto from "crypto";
import { spawn } from "child_process";

export async function POST(req: NextRequest) {
  let tempInputPath = "";
  let tempOutputPath = "";

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Proxy to remote backend if configured (Render / Production)
    const backendUrl = process.env.ENHANCER_BACKEND_URL;
    if (backendUrl) {
      console.log(`Proxying image enhancement to remote backend: ${backendUrl}`);
      try {
        const proxyFormData = new FormData();
        proxyFormData.append("file", new Blob([buffer], { type: file.type || "image/jpeg" }), file.name || "page.jpg");

        const proxyRes = await fetch(`${backendUrl.replace(/\/$/, "")}/api/enhance/image`, {
          method: "POST",
          body: proxyFormData,
        });

        if (!proxyRes.ok) {
          const errorText = await proxyRes.text();
          return NextResponse.json({ error: `Remote backend server error: ${errorText}` }, { status: proxyRes.status });
        }

        const resBuffer = await proxyRes.arrayBuffer();
        return new NextResponse(new Uint8Array(resBuffer), {
          status: 200,
          headers: {
            "Content-Type": proxyRes.headers.get("Content-Type") || "image/jpeg",
          },
        });
      } catch (proxyError: any) {
        console.error("Proxy image enhancement error:", proxyError);
        return NextResponse.json({ error: `Connection to enhancement backend failed: ${proxyError.message}` }, { status: 502 });
      }
    }

    // Local execution fallback (spawns Python CLI script)
    const tempDir = path.join(os.tmpdir(), "pdf_enhance_jobs");
    await fs.mkdir(tempDir, { recursive: true });

    const fileId = crypto.randomUUID();
    const fileExtension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    tempInputPath = path.join(tempDir, `img_${fileId}_in.${fileExtension}`);
    tempOutputPath = path.join(tempDir, `img_${fileId}_out.${fileExtension}`);

    await fs.writeFile(tempInputPath, buffer);

    // Resolve python executable path: prioritize virtual environment if exists
    let pythonPath = "python";
    const venvPythonPath = path.join(process.cwd(), "venv", "Scripts", "python.exe");
    try {
      await fs.access(venvPythonPath);
      pythonPath = venvPythonPath;
    } catch {
      // System python fallback
    }

    const scriptPath = path.join(process.cwd(), "backend", "enhance_cli.py");

    const child = spawn(
      pythonPath,
      [
        scriptPath,
        "--image",
        "--input", tempInputPath,
        "--output", tempOutputPath,
      ]
    );

    let stderrData = "";
    child.stderr.on("data", (data) => {
      stderrData += data.toString();
    });

    child.stdout.on("data", (data) => {
      // Consume stdout to prevent process block/hang
    });

    // Wait for the python CLI process to finish
    await new Promise<void>((resolve, reject) => {
      child.on("exit", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`CLI process exited with code ${code}. Stderr: ${stderrData}`));
      });
      child.on("error", (err) => {
        reject(err);
      });
    });

    // Read the enhanced image and return it
    const outputBuffer = await fs.readFile(tempOutputPath);
    const contentType = file.type || `image/${fileExtension === "png" ? "png" : "jpeg"}`;

    return new NextResponse(new Uint8Array(outputBuffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
      },
    });

  } catch (error: any) {
    console.error("Local Image Enhance API Error:", error);
    return NextResponse.json(
      { error: `Image enhancement failed: ${error.message}` },
      { status: 500 }
    );
  } finally {
    // Cleanup local temp files
    try {
      if (tempInputPath) await fs.unlink(tempInputPath);
      if (tempOutputPath) await fs.unlink(tempOutputPath);
    } catch (e) {
      // Ignored
    }
  }
}
