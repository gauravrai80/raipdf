import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import os from "os";
import { rateLimitPublicReadRequest } from "@/lib/rate-limit";
import { invalidInputResponse, jobParamsSchema } from "@/lib/validation";
import { genericJsonError } from "@/lib/api-errors";

type EnhancementStatus = {
  status?: string;
  error?: unknown;
  [key: string]: unknown;
};

function sanitizeStatus(status: EnhancementStatus) {
  if (status.status === "failed" && status.error) {
    return {
      ...status,
      error: "Enhancement failed. Please try again.",
    };
  }

  return status;
}

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ jobId: string }> }
) {
  try {
    const limitedResponse = rateLimitPublicReadRequest(req);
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
        const proxyRes = await fetch(`${backendUrl.replace(/\/$/, "")}/api/enhance/${jobId}`);
        if (!proxyRes.ok) {
          return NextResponse.json({ error: "Job status check failed on remote backend" }, { status: proxyRes.status });
        }
        const proxyData = await proxyRes.json();
        return NextResponse.json(sanitizeStatus(proxyData));
      } catch (proxyError: unknown) {
        console.error("Proxy status error:", proxyError);
        return genericJsonError("Enhancement service is temporarily unavailable. Please try again later.", 502);
      }
    }

    const jobsDir = path.join(os.tmpdir(), "pdf_enhance_jobs");
    const statusPath = path.join(jobsDir, `${jobId}.json`);

    try {
      const data = await fs.readFile(statusPath, "utf-8");
      const status = JSON.parse(data);
      return NextResponse.json(sanitizeStatus(status));
    } catch {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }
  } catch (error) {
    console.error("Enhance Status API Error:", error);
    return genericJsonError("Failed to check enhancement status. Please try again.", 500);
  }
}
