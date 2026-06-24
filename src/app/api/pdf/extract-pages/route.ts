import { NextRequest, NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const pagesToExtractStr = formData.get("pages") as string;

    if (!file) {
      return new NextResponse("No file uploaded", { status: 400 });
    }

    if (!pagesToExtractStr) {
      return new NextResponse("No pages specified to extract", { status: 400 });
    }

    // Parse the pages string (e.g., "1, 3, 5-7")
    const pagesToExtract = new Set<number>();
    const parts = pagesToExtractStr.split(",").map(p => p.trim());
    
    for (const part of parts) {
      if (part.includes("-")) {
        const [start, end] = part.split("-").map(n => parseInt(n));
        if (!isNaN(start) && !isNaN(end) && start <= end) {
          for (let i = start; i <= end; i++) pagesToExtract.add(i);
        }
      } else {
        const num = parseInt(part);
        if (!isNaN(num)) pagesToExtract.add(num);
      }
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const pdfDoc = await PDFDocument.load(buffer);
    const totalPages = pdfDoc.getPageCount();

    const newPdfDoc = await PDFDocument.create();

    const sortedPagesToExtract = Array.from(pagesToExtract).sort((a, b) => a - b);
    const zeroIndexedPages = sortedPagesToExtract
      .map(p => p - 1)
      .filter(p => p >= 0 && p < totalPages);

    if (zeroIndexedPages.length === 0) {
      return new NextResponse("No valid pages found to extract.", { status: 400 });
    }

    const copiedPages = await newPdfDoc.copyPages(pdfDoc, zeroIndexedPages);
    copiedPages.forEach(page => {
      newPdfDoc.addPage(page);
    });

    const pdfBytes = await newPdfDoc.save();

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${file.name.replace(/\.[^/.]+$/, "")}-extracted.pdf"`,
      },
    });
  } catch (error) {
    console.error("Extract pages error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new NextResponse(errorMessage || "Failed to extract pages.", { status: 500 });
  }
}
