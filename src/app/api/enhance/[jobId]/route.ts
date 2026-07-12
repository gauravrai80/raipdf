import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import os from "os";

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await props.params;

    // Proxy to external FastAPI backend if ENHANCER_BACKEND_URL is set (Production/Deployment)
    const backendUrl = process.env.ENHANCER_BACKEND_URL;
    if (backendUrl) {
      try {
        const proxyRes = await fetch(`${backendUrl.replace(/\/$/, "")}/api/enhance/${jobId}`);
        if (!proxyRes.ok) {
          return NextResponse.json({ error: "Job status check failed on remote backend" }, { status: proxyRes.status });
        }
        const proxyData = await proxyRes.json();
        return NextResponse.json(proxyData);
      } catch (proxyError: any) {
        console.error("Proxy status error:", proxyError);
        return NextResponse.json({ error: `Connection to enhancement backend failed: ${proxyError.message}` }, { status: 502 });
      }
    }

    const jobsDir = path.join(os.tmpdir(), "pdf_enhance_jobs");
    const statusPath = path.join(jobsDir, `${jobId}.json`);

    try {
      const data = await fs.readFile(statusPath, "utf-8");
      const status = JSON.parse(data);
      return NextResponse.json(status);
    } catch {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }
  } catch (error) {
    console.error("Enhance Status API Error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred while checking job status." },
      { status: 500 }
    );
  }
}
