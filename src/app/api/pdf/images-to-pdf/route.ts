import { NextRequest, NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const files = formData.getAll("files") as File[];

    if (!files || files.length === 0) {
      return new NextResponse("No files uploaded", { status: 400 });
    }

    const pdfDoc = await PDFDocument.create();

    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const lowerName = file.name.toLowerCase();
      let image;

      try {
        if (lowerName.endsWith(".png")) {
          image = await pdfDoc.embedPng(buffer);
        } else if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) {
          image = await pdfDoc.embedJpg(buffer);
        } else {
          continue; // Skip unsupported types
        }
      } catch (e) {
        console.error(`Error embedding ${file.name}:`, e);
        continue;
      }

      if (image) {
        const page = pdfDoc.addPage([image.width, image.height]);
        page.drawImage(image, {
          x: 0,
          y: 0,
          width: image.width,
          height: image.height,
        });
      }
    }

    if (pdfDoc.getPageCount() === 0) {
      throw new Error("No valid images found to convert.");
    }

    const pdfBytes = await pdfDoc.save();

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="images-converted.pdf"`,
      },
    });
  } catch (error) {
    console.error("Images to PDF conversion error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new NextResponse(errorMessage || "Failed to convert images to PDF.", { status: 500 });
  }
}
