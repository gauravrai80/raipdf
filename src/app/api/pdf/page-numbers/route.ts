import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const position = (formData.get("position") as string) || "bottom-right";
    const format = (formData.get("format") as string) || "{n}";
    const startNum = parseInt(formData.get("startNum") as string) || 1;
    const fontSize = parseInt(formData.get("fontSize") as string) || 12;
    const colorHex = (formData.get("color") as string) || "#000000";
    const pagesRange = (formData.get("pages") as string) || "all";

    if (!file) {
      return new NextResponse("No file uploaded", { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const pdfDoc = await PDFDocument.load(buffer);
    const totalPages = pdfDoc.getPageCount();

    // Determine which pages to number
    const pagesToNumber = new Set<number>();
    if (pagesRange && pagesRange.trim().toLowerCase() !== "all") {
      const parts = pagesRange.split(",").map((p) => p.trim());
      for (const part of parts) {
        if (part.includes("-")) {
          const [startStr, endStr] = part.split("-");
          const start = parseInt(startStr);
          const end = parseInt(endStr);
          if (!isNaN(start) && !isNaN(end) && start <= end) {
            for (let i = start; i <= end; i++) {
              pagesToNumber.add(i);
            }
          } else if (!isNaN(start) && !endStr) {
            // handle "2-" format (from page 2 to end)
            for (let i = start; i <= totalPages; i++) {
              pagesToNumber.add(i);
            }
          }
        } else {
          const num = parseInt(part);
          if (!isNaN(num)) {
            pagesToNumber.add(num);
          }
        }
      }
    } else {
      for (let i = 1; i <= totalPages; i++) {
        pagesToNumber.add(i);
      }
    }

    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

    // Convert hex color to rgb
    let r = 0, g = 0, b = 0;
    const cleanHex = colorHex.replace("#", "");
    if (cleanHex.length === 6) {
      r = parseInt(cleanHex.slice(0, 2), 16) / 255;
      g = parseInt(cleanHex.slice(2, 4), 16) / 255;
      b = parseInt(cleanHex.slice(4, 6), 16) / 255;
    }

    const pages = pdfDoc.getPages();

    for (let i = 0; i < totalPages; i++) {
      const pageIndex1 = i + 1;
      if (!pagesToNumber.has(pageIndex1)) {
        continue;
      }

      const page = pages[i];
      const { width, height } = page.getSize();

      // Compute page number value based on starting number
      const displayNum = pageIndex1 - 1 + startNum;
      const text = format
        .replace("{n}", displayNum.toString())
        .replace("{m}", totalPages.toString());

      const textWidth = font.widthOfTextAtSize(text, fontSize);
      const textHeight = font.heightAtSize(fontSize);
      const margin = 30;

      let x = 0;
      let y = 0;

      // X coordinate calculation
      if (position.endsWith("-left")) {
        x = margin;
      } else if (position.endsWith("-center")) {
        x = width / 2 - textWidth / 2;
      } else {
        // default to right
        x = width - textWidth - margin;
      }

      // Y coordinate calculation
      if (position.startsWith("top-")) {
        y = height - margin - textHeight;
      } else {
        // default to bottom
        y = margin;
      }

      page.drawText(text, {
        x,
        y,
        size: fontSize,
        font,
        color: rgb(r, g, b),
      });
    }

    const pdfBytes = await pdfDoc.save();

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${file.name.replace(/\.[^/.]+$/, "")}-numbered.pdf"`,
      },
    });
  } catch (error) {
    console.error("Page numbers error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new NextResponse(errorMessage || "Failed to add page numbers.", {
      status: 500,
    });
  }
}
