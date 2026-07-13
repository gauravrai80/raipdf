import { NextRequest, NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";
import { rateLimitPublicRequest } from "@/lib/rate-limit";
import { pageRangePdfInputSchema, validateFormData } from "@/lib/validation";
import { genericTextError } from "@/lib/api-errors";
import { readValidatedUpload } from "@/lib/upload-security";

export async function POST(req: NextRequest) {
  try {
    const limitedResponse = rateLimitPublicRequest(req);
    if (limitedResponse) {
      return limitedResponse;
    }

    const formData = await req.formData();
    const validatedInput = validateFormData(formData, pageRangePdfInputSchema);
    if (!validatedInput.success) {
      return validatedInput.response;
    }
    const { file, pages: pagesToRemoveStr } = validatedInput.data;

    // Parse the pages string (e.g., "1, 3, 5-7")
    const pagesToRemove = new Set<number>();
    const parts = pagesToRemoveStr.split(",").map(p => p.trim());
    
    for (const part of parts) {
      if (part.includes("-")) {
        const [start, end] = part.split("-").map(n => parseInt(n));
        if (!isNaN(start) && !isNaN(end) && start <= end) {
          for (let i = start; i <= end; i++) pagesToRemove.add(i);
        }
      } else {
        const num = parseInt(part);
        if (!isNaN(num)) pagesToRemove.add(num);
      }
    }

    const upload = await readValidatedUpload(file, "pdf");
    if (!upload.success) {
      return upload.response;
    }
    const buffer = upload.buffer;
    const pdfDoc = await PDFDocument.load(buffer);
    const totalPages = pdfDoc.getPageCount();

    // Remove pages from end to start to avoid shifting index issues
    const sortedPagesToRemove = Array.from(pagesToRemove).sort((a, b) => b - a);

    for (const pageNum of sortedPagesToRemove) {
      // Users input 1-indexed, pdf-lib is 0-indexed
      const zeroIndexed = pageNum - 1;
      if (zeroIndexed >= 0 && zeroIndexed < totalPages) {
        pdfDoc.removePage(zeroIndexed);
      }
    }

    if (pdfDoc.getPageCount() === 0) {
      return new NextResponse("Cannot remove all pages from a PDF.", { status: 400 });
    }

    const pdfBytes = await pdfDoc.save();

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${file.name.replace(/\.[^/.]+$/, "")}-reduced.pdf"`,
      },
    });
  } catch (error) {
    console.error("Remove pages error:", error);
    return genericTextError("Failed to remove pages. Please try again.", 500);
  }
}
