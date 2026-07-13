import { NextResponse } from "next/server";

export function genericJsonError(message = "Something went wrong. Please try again later.", status = 500) {
  return NextResponse.json({ error: message }, { status });
}

export function genericTextError(message = "Something went wrong. Please try again later.", status = 500) {
  return new NextResponse(message, { status });
}

export function conversionServiceUnavailable() {
  return genericTextError("Conversion service is temporarily unavailable. Please try again later.", 503);
}

export function conversionFailed() {
  return genericTextError("Failed to convert document. Please try again.", 500);
}

