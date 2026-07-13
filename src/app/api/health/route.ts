import { NextResponse } from "next/server";
import { rateLimitPublicReadRequest } from "@/lib/rate-limit";

export async function GET(req: Request) {
  const limitedResponse = rateLimitPublicReadRequest(req);
  if (limitedResponse) {
    return limitedResponse;
  }

  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
}
