import { NextRequest, NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";
import { rateLimitPublicRequest } from "@/lib/rate-limit";
import { organizePdfInputSchema, validateFormData } from "@/lib/validation";
import { readValidatedUpload } from "@/lib/upload-security";

export async function POST(req: NextRequest) {
  try {
    const limitedResponse = rateLimitPublicRequest(req);
    if (limitedResponse) {
      return limitedResponse;
    }

    const formData = await req.formData();
    const validatedInput = validateFormData(formData, organizePdfInputSchema);
    if (!validatedInput.success) {
      return validatedInput.response;
    }
    const { file, pageOrder } = validatedInput.data;

    const upload = await readValidatedUpload(file, "pdf");
    if (!upload.success) {
      return upload.response;
    }
    const pdfDoc = await PDFDocument.load(upload.buffer);
    if (pageOrder.some((pageIndex) => pageIndex >= pdfDoc.getPageCount())) {
      return NextResponse.json({ error: "Page order contains an out-of-range page index." }, { status: 400 });
    }

    const newPdfDoc = await PDFDocument.create();
    const copiedPages = await newPdfDoc.copyPages(pdfDoc, pageOrder);
    copiedPages.forEach((page) => {
      newPdfDoc.addPage(page);
    });

    const pdfBytes = await newPdfDoc.save();

    return new NextResponse(pdfBytes as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${file.name.replace(/\.[^/.]+$/, "")}-organized.pdf"`,
      },
    });
  } catch (error) {
    console.error("Organize PDF Error:", error);
    return NextResponse.json(
      { error: "Failed to organize PDF. It might be encrypted or corrupted." },
      { status: 500 }
    );
  }
}
