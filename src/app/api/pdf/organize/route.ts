import { NextRequest, NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
    if (!rateLimit(ip, 10, 60000)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const pageOrderStr = formData.get("pageOrder") as string;

    if (!file) {
      return NextResponse.json(
        { error: "No file uploaded" },
        { status: 400 }
      );
    }

    if (!pageOrderStr) {
      return NextResponse.json(
        { error: "No page order provided" },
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

    const pageOrder = JSON.parse(pageOrderStr) as number[];
    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await PDFDocument.load(arrayBuffer);
    const totalPages = pdfDoc.getPageCount();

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
