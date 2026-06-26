"use client";

import { useState } from "react";
import { useScannerStore } from "./store";
import { PageStrip } from "./PageStrip";
import { ScannerToolbar } from "./ScannerToolbar";
import { DocumentCanvas } from "./DocumentCanvas";
import { FilterPanel } from "./FilterPanel";
import { AdjustmentSliders } from "./AdjustmentSliders";
import { OCRPanel } from "./OCRPanel";
import { ExportPanel } from "./ExportPanel";
import { CameraCapture } from "./CameraCapture";
import { Info, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function ScannerPreview() {
  const { pages, currentPageId, isSettingsOpen, toggleSettingsOpen } = useScannerStore();
  const [isEditingCrop, setIsEditingCrop] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  const activePage = pages.find((p) => p.id === currentPageId);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  // Compute total file size (defaulting to 1.4MB per page if file is not present)
  const totalSizeBytes = pages.reduce((acc, p) => {
    return acc + (p.file?.size || 1.4 * 1024 * 1024);
  }, 0);

  return (
    <div className="flex flex-col lg:flex-row flex-1 h-[calc(100vh-210px)] min-h-0 bg-background border border-border rounded-[24px] overflow-hidden shadow-xl animate-fade-in select-none relative">
      {/* Left Thumbnail Strip */}
      <PageStrip onCameraTrigger={() => setIsCameraOpen(true)} />

      {/* Main Workspace Preview (Toolbar, Canvas, Bottom Actions) */}
      <div className="flex-1 flex flex-col bg-muted/20 min-h-0 min-w-0 overflow-hidden relative">
        <ScannerToolbar isEditingCrop={isEditingCrop} setIsEditingCrop={setIsEditingCrop} />
        
        <DocumentCanvas isEditingCrop={isEditingCrop} setIsEditingCrop={setIsEditingCrop} />
        
        <ExportPanel />
      </div>

      {/* Mobile Sidebar Backdrop */}
      {isSettingsOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={toggleSettingsOpen}
        />
      )}

      {/* Right Settings Panel (Details, Filter, Adjustments) */}
      <aside
        className={cn(
          "fixed lg:static inset-y-0 right-0 z-40 w-80 bg-card border-l border-border flex flex-col p-4 gap-6 overflow-y-auto custom-scrollbar transition-transform duration-300 lg:translate-x-0 lg:flex",
          isSettingsOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"
        )}
      >
        {/* Document Details Section */}
        <section className="flex flex-col gap-2">
          <div className="flex justify-between items-center lg:block">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Document Details
            </h3>
            <button
              onClick={toggleSettingsOpen}
              className="lg:hidden text-xs text-primary font-bold hover:underline"
            >
              Close
            </button>
          </div>
          <div className="bg-secondary/40 border border-border rounded-xl p-3 flex flex-col gap-2 text-xs font-semibold">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Total Pages</span>
              <span className="text-foreground">{pages.length} Pages</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Estimated Size</span>
              <span className="text-foreground">{formatFileSize(totalSizeBytes)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-foreground font-mono">300 DPI</span>
            </div>
          </div>
        </section>

        {/* Preset Filters List */}
        <FilterPanel />

        {/* Slider Controls */}
        <AdjustmentSliders />

        {/* OCR Triggering & Management */}
        <OCRPanel />

        {/* Warning / Tip Banner */}
        <div className="mt-auto p-3.5 rounded-xl bg-primary/5 border border-primary/10 flex gap-2.5 items-start">
          <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <p className="text-[10px] font-medium leading-relaxed text-primary/80">
            For maximum OCR scanning accuracy, align document borders flat with clean overhead lighting.
          </p>
        </div>
      </aside>

      {/* Camera Capture Modal */}
      <CameraCapture isOpen={isCameraOpen} onClose={() => setIsCameraOpen(false)} />
    </div>
  );
}
