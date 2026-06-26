"use client";

import { useScannerStore } from "./store";
import { useState } from "react";
import Tesseract from "tesseract.js";
import { Copy, Download, FileText, Loader2, Sparkles, AlertCircle } from "lucide-react";
import { AppButton } from "@/components/ui/AppButton";
import { toast } from "sonner";

export function OCRPanel() {
  const { currentPageId, pages, enableOcr, setEnableOcr, updatePageOcr } = useScannerStore();
  const page = pages.find((p) => p.id === currentPageId);

  const [showTextPreview, setShowTextPreview] = useState(false);

  const runOcrOnActivePage = async () => {
    if (!page || !page.croppedUrl) return;

    updatePageOcr(page.id, {
      isOcrRunning: true,
      isOcrError: false,
      ocrProgress: 0,
    });

    try {
      const result = await Tesseract.recognize(page.croppedUrl, "eng", {
        logger: (m) => {
          if (m.status === "recognizing") {
            updatePageOcr(page.id, { ocrProgress: Math.round(m.progress * 100) });
          }
        },
      });

      const text = result.data.text;
      updatePageOcr(page.id, {
        ocrText: text,
        isOcrRunning: false,
      });
      toast.success("OCR Text extracted successfully!");
      setShowTextPreview(true);
    } catch (err) {
      console.error("OCR process error:", err);
      updatePageOcr(page.id, {
        isOcrRunning: false,
        isOcrError: true,
      });
      toast.error("Failed to extract text. Please try again.");
    }
  };

  const handleCopyText = () => {
    if (page?.ocrText) {
      navigator.clipboard.writeText(page.ocrText);
      toast.success("Text copied to clipboard!");
    }
  };

  const handleDownloadTxt = () => {
    if (!page?.ocrText) return;
    const element = document.createElement("a");
    const file = new Blob([page.ocrText], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = `ocr_page_${pages.findIndex((p) => p.id === page.id) + 1}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  if (!page) return null;

  return (
    <div className="flex flex-col gap-4 border-t border-border pt-4 select-none">
      {/* OCR Controls */}
      <div className="flex items-center justify-between">
        <label className="relative inline-flex items-center cursor-pointer select-none">
          <input
            type="checkbox"
            checked={enableOcr}
            onChange={(e) => setEnableOcr(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-secondary dark:bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
          <span className="ml-3 font-semibold text-xs text-foreground">
            Searchable PDF (OCR)
          </span>
        </label>

        <AppButton
          variant="secondary"
          size="sm"
          onClick={runOcrOnActivePage}
          disabled={page.isOcrRunning}
          className="text-xs h-8 px-3 gap-1"
        >
          {page.isOcrRunning ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Scanning...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span>Extract Text</span>
            </>
          )}
        </AppButton>
      </div>

      {/* OCR Progress bar */}
      {page.isOcrRunning && (
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
            <span>Reading image pixels...</span>
            <span>{page.ocrProgress}%</span>
          </div>
          <div className="w-full bg-secondary dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-primary h-full rounded-full transition-all duration-200"
              style={{ width: `${page.ocrProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* OCR Error Info */}
      {page.isOcrError && (
        <div className="flex items-center gap-2 p-2.5 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>OCR recognition failed. Please try again.</span>
        </div>
      )}

      {/* Extracted Text Area */}
      {page.ocrText && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setShowTextPreview(!showTextPreview)}
              className="text-xs font-bold text-primary hover:underline"
            >
              {showTextPreview ? "Hide OCR Text" : "Show OCR Text"}
            </button>
            
            {showTextPreview && (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleCopyText}
                  className="p-1 hover:bg-secondary rounded text-muted-foreground hover:text-foreground transition-colors"
                  title="Copy Text"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={handleDownloadTxt}
                  className="p-1 hover:bg-secondary rounded text-muted-foreground hover:text-foreground transition-colors"
                  title="Download TXT"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {showTextPreview && (
            <textarea
              readOnly
              value={page.ocrText}
              className="w-full h-24 text-xs bg-secondary/40 border border-border rounded-lg p-2 resize-none focus:outline-none font-mono focus:ring-1 focus:ring-primary"
            />
          )}
        </div>
      )}
    </div>
  );
}
