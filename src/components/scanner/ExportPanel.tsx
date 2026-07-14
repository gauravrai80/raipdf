"use client";

import { useState } from "react";
import { useScannerStore } from "./store";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import JSZip from "jszip";
import Tesseract from "tesseract.js";
import { Download } from "lucide-react";
import { AppButton } from "@/components/ui/AppButton";
import { toast } from "sonner";
import { recordHistory } from "@/lib/utils";

type ScannerExportFormat = "pdf-high" | "pdf-compressed" | "jpg" | "png";
type PageSize = "a4" | "letter" | "legal" | "original";
type ExportMargin = "none" | "small" | "medium" | "large";

interface OcrWord {
  text: string;
  bbox: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  };
}

const isOcrWord = (value: unknown): value is OcrWord => {
  if (!value || typeof value !== "object") return false;

  const word = value as Partial<OcrWord>;
  const bbox = word.bbox;

  return (
    typeof word.text === "string" &&
    !!bbox &&
    typeof bbox.x0 === "number" &&
    typeof bbox.y0 === "number" &&
    typeof bbox.x1 === "number" &&
    typeof bbox.y1 === "number"
  );
};

const getOcrWords = (data: unknown): OcrWord[] => {
  const words = (data as { words?: unknown }).words;

  if (Array.isArray(words)) {
    return words.filter(isOcrWord);
  }

  if (words && typeof words === "object") {
    return Object.values(words).filter(isOcrWord);
  }

  return [];
};

export function ExportPanel() {
  const { pages, enableOcr, exportFormat, setExportFormat, setIsProcessing } = useScannerStore();

  const [pageSize, setPageSize] = useState<PageSize>("a4");
  const [quality] = useState<"high" | "balanced" | "compressed">("high");
  const [margin, setMargin] = useState<ExportMargin>("none");

  const dataUrlToArrayBuffer = (dataUrl: string) => {
    const base64 = dataUrl.split(",")[1];
    const binary = window.atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  };

  const handleExport = async () => {
    if (pages.length === 0) {
      toast.error("Please add at least one page to scan.");
      return;
    }

    setIsProcessing(true, "Preparing pages for export...");

    try {
      if (exportFormat.startsWith("pdf")) {
        // PDF Export
        const pdfDoc = await PDFDocument.create();
        const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

        // Quality compression factor
        const compressionQuality =
          exportFormat === "pdf-compressed" || quality === "compressed"
            ? 0.5
            : quality === "balanced"
            ? 0.75
            : 0.92;

        for (let i = 0; i < pages.length; i++) {
          const page = pages[i];
          setIsProcessing(true, `Processing page ${i + 1} of ${pages.length}...`);

          // 1. Resize/compress image if needed using standard canvas helper
          const img = new Image();
          img.src = page.croppedUrl;
          await new Promise((res) => (img.onload = res));

          const canvas = document.createElement("canvas");
          let targetWidth = img.width;
          let targetHeight = img.height;

          // Scale down if compressed
          if (exportFormat === "pdf-compressed" || quality === "compressed") {
            const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
            targetWidth = img.width * scale;
            targetHeight = img.height * scale;
          }

          canvas.width = targetWidth;
          canvas.height = targetHeight;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, targetWidth, targetHeight);

          const compressedDataUrl = canvas.toDataURL("image/jpeg", compressionQuality);
          const imageBytes = dataUrlToArrayBuffer(compressedDataUrl);
          const embeddedImage = await pdfDoc.embedJpg(imageBytes);

          // 2. Determine Page Dimensions in points (1 inch = 72 points)
          let pageW = 595.27; // A4 default
          let pageH = 841.89;

          if (pageSize === "letter") {
            pageW = 612;
            pageH = 792;
          } else if (pageSize === "legal") {
            pageW = 612;
            pageH = 1008;
          } else if (pageSize === "original") {
            // Assume 1 pixel = 0.75 points (equivalent to 96 DPI -> 72 points conversion)
            pageW = targetWidth * 0.75;
            pageH = targetHeight * 0.75;
          }

          // Apply margins
          let marginPoints = 0;
          if (margin === "small") marginPoints = 12;
          else if (margin === "medium") marginPoints = 24;
          else if (margin === "large") marginPoints = 36;

          const printableWidth = pageW - marginPoints * 2;
          const printableHeight = pageH - marginPoints * 2;

          // Fit image maintaining aspect ratio
          const imgRatio = targetWidth / targetHeight;
          const printableRatio = printableWidth / printableHeight;

          let drawWidth = printableWidth;
          let drawHeight = printableHeight;

          if (imgRatio > printableRatio) {
            drawHeight = printableWidth / imgRatio;
          } else {
            drawWidth = printableHeight * imgRatio;
          }

          const drawX = marginPoints + (printableWidth - drawWidth) / 2;
          const drawY = marginPoints + (printableHeight - drawHeight) / 2;

          // 3. Create PDF Page
          const pdfPage = pdfDoc.addPage([pageW, pageH]);
          pdfPage.drawImage(embeddedImage, {
            x: drawX,
            y: drawY,
            width: drawWidth,
            height: drawHeight,
          });

          // 4. Perform/Retrieve OCR and Draw Invisible Text Layer
          if (enableOcr) {
            setIsProcessing(
              true,
              `Running text recognition on page ${i + 1} of ${pages.length}...`
            );

            try {
              const ocrResult = await Tesseract.recognize(page.croppedUrl, "eng");
              const ocrWords = getOcrWords(ocrResult.data);

              // Scale factors from original cropped image to drawn PDF position
              const scaleX = drawWidth / img.width;
              const scaleY = drawHeight / img.height;

              for (const w of ocrWords) {
                const { bbox, text } = w;
                const wordWidth = (bbox.x1 - bbox.x0) * scaleX;
                const wordHeight = (bbox.y1 - bbox.y0) * scaleY;

                // PDF Y-coordinate is from bottom-left
                const wordX = drawX + bbox.x0 * scaleX;
                const wordY = drawY + (img.height - bbox.y1) * scaleY;

                // Adjust font size slightly
                const fontSize = Math.max(4, wordHeight * 0.95);

                pdfPage.drawText(text, {
                  x: wordX,
                  y: wordY,
                  size: fontSize,
                  font: helveticaFont,
                  color: rgb(0, 0, 0),
                  opacity: 0.001, // Make text copy-pasteable but invisible
                  maxWidth: wordWidth * 1.1,
                });
              }
            } catch (ocrErr) {
              console.error(`OCR failed on page ${i + 1}:`, ocrErr);
              // Continue exporting without text layer on error
            }
          }
        }

        // Save and trigger download
        setIsProcessing(true, "Finalizing PDF document...");
        const pdfBytes = await pdfDoc.save();
        const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
        const downloadUrl = URL.createObjectURL(blob);

        const element = document.createElement("a");
        element.href = downloadUrl;
        element.download = `scanned_document_${Date.now()}.pdf`;
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);

        // Record history in workspace db
        await recordHistory("Document Scanner");
        toast.success("Document PDF compiled and downloaded!");
      } else {
        // ZIP Image Export
        setIsProcessing(true, "Packaging image files...");
        const zip = new JSZip();

        pages.forEach((p, idx) => {
          const extension = exportFormat === "jpg" ? "jpg" : "png";

          // Parse base64
          const base64 = p.croppedUrl.split(",")[1];
          zip.file(`scanned_page_${idx + 1}.${extension}`, base64, { base64: true });
        });

        const zipBlob = await zip.generateAsync({ type: "blob" });
        const downloadUrl = URL.createObjectURL(zipBlob);

        const element = document.createElement("a");
        element.href = downloadUrl;
        element.download = `scanned_images_${Date.now()}.zip`;
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);

        await recordHistory("Document Scanner");
        toast.success("Scanned pages exported as ZIP!");
      }
    } catch (error) {
      console.error("Export failure:", error);
      toast.error("An error occurred during file compilation.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-16 py-2.5 bg-card border-t border-border flex items-center px-4 sm:px-6 z-10 select-none">
      {/* Export Settings & Action Button Container */}
      <div className="flex flex-wrap items-center gap-3 sm:gap-4 md:gap-5 w-full">
        {/* Format Select */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase shrink-0 hidden sm:inline">Format:</span>
          <select
            value={exportFormat}
            onChange={(e) => setExportFormat(e.target.value as ScannerExportFormat)}
            className="bg-secondary dark:bg-zinc-800 border border-border text-foreground rounded-lg text-xs font-semibold px-2.5 py-1.5 focus:ring-1 focus:ring-primary focus:outline-none shrink-0 cursor-pointer"
          >
            <option value="pdf-high">PDF (High Quality)</option>
            <option value="pdf-compressed">PDF (Compressed)</option>
            <option value="jpg">JPG Images (ZIP)</option>
            <option value="png">PNG Images (ZIP)</option>
          </select>
        </div>

        {exportFormat.startsWith("pdf") && (
          <>
            <div className="h-5 w-px bg-border shrink-0" />

            {/* Size Select */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <span className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase shrink-0 hidden sm:inline">Size:</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value as PageSize)}
                className="bg-secondary dark:bg-zinc-800 border border-border text-foreground rounded-lg text-xs font-semibold px-2.5 py-1.5 focus:ring-1 focus:ring-primary focus:outline-none shrink-0 cursor-pointer"
              >
                <option value="a4">A4</option>
                <option value="letter">Letter</option>
                <option value="legal">Legal</option>
                <option value="original">Original</option>
              </select>
            </div>

            <div className="h-5 w-px bg-border shrink-0" />

            {/* Margins Select */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <span className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase shrink-0 hidden sm:inline">Margins:</span>
              <select
                value={margin}
                onChange={(e) => setMargin(e.target.value as ExportMargin)}
                className="bg-secondary dark:bg-zinc-800 border border-border text-foreground rounded-lg text-xs font-semibold px-2.5 py-1.5 focus:ring-1 focus:ring-primary focus:outline-none shrink-0 cursor-pointer"
              >
                <option value="none">None</option>
                <option value="small">Small</option>
                <option value="medium">Medium</option>
                <option value="large">Large</option>
              </select>
            </div>
          </>
        )}

        <div className="h-5 w-px bg-border shrink-0" />

        {/* Circular Download Button */}
        <AppButton
          variant="primary"
          onClick={handleExport}
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full p-0 flex items-center justify-center shadow-lg shadow-primary/15 shrink-0"
          title={exportFormat.startsWith("pdf") ? "Download PDF" : "Download Images"}
        >
          <Download className="w-4.5 h-4.5 sm:w-5 sm:h-5 shrink-0" />
        </AppButton>
      </div>
    </div>
  );
}
