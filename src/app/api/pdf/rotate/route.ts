import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, degrees } from "pdf-lib";
import { rateLimitPublicRequest } from "@/lib/rate-limit";
import { rotatePdfInputSchema, validateFormData } from "@/lib/validation";
import { readValidatedUpload } from "@/lib/upload-security";

export async function POST(req: NextRequest) {
  try {
    const limitedResponse = rateLimitPublicRequest(req);
    if (limitedResponse) {
      return limitedResponse;
    }

    const formData = await req.formData();
    const validatedInput = validateFormData(formData, rotatePdfInputSchema);
    if (!validatedInput.success) {
      return validatedInput.response;
    }
    const { file, pages: pagesStr } = validatedInput.data;
    const rotation = Number(validatedInput.data.rotation);

    const upload = await readValidatedUpload(file, "pdf");
    if (!upload.success) {
      return upload.response;
    }
    const pdfDoc = await PDFDocument.load(upload.buffer);
    const pages = pdfDoc.getPages();
    const totalPages = pages.length;

    let pagesToRotate: number[];
    if (pagesStr && pagesStr.trim()) {
      const pagesToRotateSet = new Set<number>();
      const parts = pagesStr.split(",").map((p) => p.trim());

      for (const part of parts) {
        if (part.includes("-")) {
          const [start, end] = part.split("-").map((n) => parseInt(n));
          if (!isNaN(start) && !isNaN(end) && start <= end) {
            for (let i = start; i <= end; i++) pagesToRotateSet.add(i);
          }
        } else {
          const num = parseInt(part);
          if (!isNaN(num)) pagesToRotateSet.add(num);
        }
      }

      pagesToRotate = Array.from(pagesToRotateSet)
        .map((p) => p - 1)
        .filter((p) => p >= 0 && p < totalPages);
    } else {
      pagesToRotate = pages.map((_, i) => i);
    }

    for (const pageIndex of pagesToRotate) {
      const page = pages[pageIndex];
      const currentRotation = page.getRotation().angle;
      page.setRotation(degrees(currentRotation + rotation));
    }

    const pdfBytes = await pdfDoc.save();

    return new NextResponse(pdfBytes as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${file.name.replace(/\.[^/.]+$/, "")}-rotated.pdf"`,
      },
    });
  } catch (error) {
    console.error("Rotate PDF Error:", error);
    return NextResponse.json(
      { error: "Failed to rotate PDF. It might be encrypted or corrupted." },
      { status: 500 }
    );
  }
}
