"use client";

import { useEffect, useState } from "react";
import { useScannerStore } from "@/components/scanner/store";
import { ScannerUpload } from "@/components/scanner/ScannerUpload";
import { ScannerPreview } from "@/components/scanner/ScannerPreview";
import { ProcessingDialog } from "@/components/scanner/ProcessingDialog";
import { CameraCapture } from "@/components/scanner/CameraCapture";
import { MobileScannerFlow } from "@/components/scanner/MobileScannerFlow";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Scan } from "lucide-react";
import Link from "next/link";

export default function DocumentScannerPage() {
  const { pages, resetWorkspace } = useScannerStore();
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Clean up store URLs when leaving the page to avoid memory leaks
  useEffect(() => {
    return () => {
      resetWorkspace();
    };
  }, [resetWorkspace]);

  if (isMobile) {
    return (
      <div className="fixed inset-0 z-70 bg-zinc-950 text-zinc-50 flex flex-col overflow-hidden animate-fade-in">
        <MobileScannerFlow />
        <ProcessingDialog />
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 p-4 sm:p-6 animate-fade-in">
      {/* Header section with back navigation */}
      <div className="flex items-center gap-4 mb-4">
        <Link href="/tools">
          <Button variant="ghost" size="icon" className="rounded-full hover:bg-muted/50">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Scan className="w-8 h-8 text-primary" />
            Document Scanner
          </h1>
          <p className="text-muted-foreground mt-1">
            Scan documents, enhance image quality, detect edges automatically and convert to PDF.
          </p>
        </div>
      </div>

      {pages.length === 0 ? (
        <ScannerUpload onCameraTrigger={() => setIsCameraOpen(true)} />
      ) : (
        <ScannerPreview />
      )}

      {/* Background Processing & OCR dialog */}
      <ProcessingDialog />

      {/* Camera Capture Modal */}
      <CameraCapture isOpen={isCameraOpen} onClose={() => setIsCameraOpen(false)} />
    </div>
  );
}
