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
