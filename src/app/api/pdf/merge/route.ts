import { NextRequest, NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";
import { rateLimitPublicRequest } from "@/lib/rate-limit";
import { mergePdfInputSchema, validateFilesFormData } from "@/lib/validation";
import { readValidatedUpload } from "@/lib/upload-security";

export async function POST(req: NextRequest) {
  try {
    const limitedResponse = rateLimitPublicRequest(req);
    if (limitedResponse) {
      return limitedResponse;
    }

    const formData = await req.formData();
    const validatedInput = validateFilesFormData(formData, mergePdfInputSchema, ["files"]);
    if (!validatedInput.success) {
      return validatedInput.response;
    }
    const { files } = validatedInput.data;

    const mergedPdf = await PDFDocument.create();

    for (const file of files) {
      const upload = await readValidatedUpload(file, "pdf");
      if (!upload.success) {
        return upload.response;
      }
      const pdf = await PDFDocument.load(upload.buffer);
      const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
      copiedPages.forEach((page) => {
        mergedPdf.addPage(page);
      });
    }

    const mergedPdfBytes = await mergedPdf.save();

    return new NextResponse(mergedPdfBytes as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "attachment; filename=merged.pdf",
      },
    });
  } catch (error) {
    console.error("Merge PDF Error:", error);
    return NextResponse.json(
      { error: "Failed to merge PDF files. They might be encrypted or corrupted." },
      { status: 500 }
    );
  }
}
