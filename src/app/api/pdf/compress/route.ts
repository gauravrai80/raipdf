import { NextRequest, NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return new NextResponse("No file uploaded", { status: 400 });
    }

    const inputBuffer = await file.arrayBuffer();
    const inputBytes = new Uint8Array(inputBuffer);

    // Load the PDF document - ignoring encryption and minor errors for broader compat
    const pdfDoc = await PDFDocument.load(inputBytes, {
      ignoreEncryption: true,
    });

    // Copy all pages into a new document to strip unused objects,
    // orphaned resources, and redundant metadata
    const compressedPdf = await PDFDocument.create();

    const pages = await compressedPdf.copyPages(
      pdfDoc,
      pdfDoc.getPageIndices()
    );
    for (const page of pages) {
      compressedPdf.addPage(page);
    }

    // Copy basic metadata
    const title = pdfDoc.getTitle();
    const author = pdfDoc.getAuthor();
    const subject = pdfDoc.getSubject();
    if (title) compressedPdf.setTitle(title);
    if (author) compressedPdf.setAuthor(author);
    if (subject) compressedPdf.setSubject(subject);

    // Serialize with object streams enabled for smaller output
    const compressedBytes = await compressedPdf.save({
      useObjectStreams: true,
      addDefaultPage: false,
    });

    // If the "compressed" version is somehow larger, return the original
    const outputBytes =
      compressedBytes.length < inputBytes.length ? compressedBytes : inputBytes;

    return new NextResponse(Buffer.from(outputBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="compressed.pdf"`,
      },
    });
  } catch (error) {
    console.error("Compression error:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return new NextResponse(errorMessage || "Internal server error", {
      status: 500,
    });
  }
}
