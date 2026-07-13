import { NextRequest, NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";
import { rateLimitPublicRequest } from "@/lib/rate-limit";
import { imagesToPdfInputSchema, validateFilesFormData } from "@/lib/validation";
import { genericTextError } from "@/lib/api-errors";
import { readValidatedUpload } from "@/lib/upload-security";

export async function POST(req: NextRequest) {
  try {
    const limitedResponse = rateLimitPublicRequest(req);
    if (limitedResponse) {
      return limitedResponse;
    }

    const formData = await req.formData();
    const validatedInput = validateFilesFormData(formData, imagesToPdfInputSchema, ["files"]);
    if (!validatedInput.success) {
      return validatedInput.response;
    }
    const { files } = validatedInput.data;

    const pdfDoc = await PDFDocument.create();

    for (const file of files) {
      const upload = await readValidatedUpload(file, "image");
      if (!upload.success) {
        return upload.response;
      }
      const buffer = upload.buffer;
      const lowerName = file.name.toLowerCase();
      let image;

      try {
        if (lowerName.endsWith(".png")) {
          image = await pdfDoc.embedPng(buffer);
        } else if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) {
          image = await pdfDoc.embedJpg(buffer);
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
    return genericTextError("Failed to convert images to PDF. Please try again.", 500);
  }
}
