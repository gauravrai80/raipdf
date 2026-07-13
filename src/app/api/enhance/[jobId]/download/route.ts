import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import os from "os";
import { rateLimitPublicRequest } from "@/lib/rate-limit";
import { invalidInputResponse, jobParamsSchema } from "@/lib/validation";
import { genericJsonError } from "@/lib/api-errors";

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ jobId: string }> }
) {
  try {
    const limitedResponse = rateLimitPublicRequest(req);
    if (limitedResponse) {
      return limitedResponse;
    }

    const parsedParams = jobParamsSchema.safeParse(await props.params);
    if (!parsedParams.success) {
      return invalidInputResponse(parsedParams.error);
    }
    const { jobId } = parsedParams.data;

    // Proxy to external FastAPI backend if ENHANCER_BACKEND_URL is set (Production/Deployment)
    const backendUrl = process.env.ENHANCER_BACKEND_URL;
    if (backendUrl) {
      try {
        const proxyRes = await fetch(`${backendUrl.replace(/\/$/, "")}/api/enhance/${jobId}/download`);
        if (!proxyRes.ok) {
          return NextResponse.json({ error: "Enhanced file not ready or not found on remote backend" }, { status: proxyRes.status });
        }
        const fileBuffer = await proxyRes.arrayBuffer();
        const contentDisposition = proxyRes.headers.get("Content-Disposition") || `attachment; filename="enhanced.pdf"`;
        return new NextResponse(new Uint8Array(fileBuffer), {
          status: 200,
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": contentDisposition,
          },
        });
      } catch (proxyError: unknown) {
        console.error("Proxy download error:", proxyError);
        return genericJsonError("Enhancement service is temporarily unavailable. Please try again later.", 502);
      }
    }

    const jobsDir = path.join(os.tmpdir(), "pdf_enhance_jobs");
    const statusPath = path.join(jobsDir, `${jobId}.json`);
    const outputPath = path.join(jobsDir, `${jobId}_output.pdf`);

    // Check if status file exists
    let fileName = "enhanced.pdf";
    try {
      const statusData = await fs.readFile(statusPath, "utf-8");
      const statusObj = JSON.parse(statusData);
      if (statusObj.fileName) {
        const origName = statusObj.fileName.replace(/\.pdf$/i, "");
        fileName = `${origName}_enhanced.pdf`;
      }
    } catch {
      // Fallback if status file doesn't exist
    }

    // Try to read output file
    try {
      const fileBuffer = await fs.readFile(outputPath);
      return new NextResponse(new Uint8Array(fileBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${encodeURIComponent(fileName)}"`,
        },
      });
    } catch {
      return NextResponse.json({ error: "Enhanced file not ready or not found." }, { status: 404 });
    }
  } catch (error) {
    console.error("Enhance Download API Error:", error);
    return genericJsonError("Failed to download enhanced PDF. Please try again.", 500);
  }
}
