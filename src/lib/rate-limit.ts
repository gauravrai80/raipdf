import { NextResponse } from "next/server";

const rateLimitMap = new Map<string, { count: number; lastReset: number }>();

export function rateLimit(ip: string, limit: number = 10, windowMs: number = 60000) {
  const now = Date.now();
  const windowStart = now - windowMs;

  let record = rateLimitMap.get(ip);
  if (!record || record.lastReset < windowStart) {
    record = { count: 1, lastReset: now };
    rateLimitMap.set(ip, record);
    return true;
  }

  if (record.count >= limit) {
    return false;
  }

  record.count += 1;
  return true;
}

export function getIp(req: Request) {
  return req.headers.get("x-forwarded-for") || "127.0.0.1";
}
