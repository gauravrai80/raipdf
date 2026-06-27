import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, degrees } from "pdf-lib";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
    if (!rateLimit(ip, 10, 60000)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const rotation = parseInt(formData.get("rotation") as string);
    const pagesStr = formData.get("pages") as string;

    if (!file) {
      return NextResponse.json(
        { error: "No file uploaded" },
        { status: 400 }
      );
    }

    if (!rotation || ![0, 90, 180, 270].includes(rotation)) {
      return NextResponse.json(
        { error: "Invalid rotation angle. Must be 90, 180, or 270." },
        { status: 400 }
      );
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json(
        { error: "Invalid file type. Only PDFs are allowed." },
        { status: 400 }
      );
    }

    if (file.size > 50 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File size exceeds 50MB limit." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await PDFDocument.load(arrayBuffer);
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
