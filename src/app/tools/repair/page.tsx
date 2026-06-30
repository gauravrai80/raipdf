"use client";

import { useState, useEffect } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { Wrench, FileDown, ArrowLeft, Loader2, AlertCircle, CheckCircle } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { recordHistory } from "@/lib/utils";

const PROGRESS_STEPS = [
  "Analyzing PDF structure...",
  "Scanning for malformed cross-reference tables...",
  "Rebuilding PDF streams and object trees...",
  "Optimizing and saving repaired document..."
];

export default function RepairPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [deepRecoveryStatus, setDeepRecoveryStatus] = useState<string | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>("");
  const [outputSize, setOutputSize] = useState<number | null>(null);
  const [repairMethod, setRepairMethod] = useState<string | null>(null);

  // Animate status text during processing
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isProcessing && !deepRecoveryStatus) {
      setCurrentStep(0);
      interval = setInterval(() => {
        setCurrentStep((prev) => {
          if (prev < PROGRESS_STEPS.length - 1) {
            return prev + 1;
          }
          return prev;
        });
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [isProcessing, deepRecoveryStatus]);

  const handleUpload = async (files: File[]) => {
    if (files.length > 0) {
      const selected = files[0];

      // Client-side check for valid PDF magic header
      try {
        const headerBuffer = await selected.slice(0, 1024).arrayBuffer();
        const headerText = new TextDecoder().decode(new Uint8Array(headerBuffer));
        if (!headerText.includes("%PDF-")) {
          toast.error("The selected file is not a valid PDF. It may be an HTML page or another format renamed to .pdf.");
          return;
        }
      } catch (err) {
        console.warn("Failed client-side PDF header validation check:", err);
      }

      setFile(selected);
      setOutputUrl(null);
      setOutputSize(null);
      setRepairMethod(null);
    }
  };

  const handleRepair = async () => {
    if (!file) return;

    try {
      setIsProcessing(true);
      setDeepRecoveryStatus(null);
      
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/pdf/repair", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Backend repair failed");
      }

      const method = response.headers.get("X-Repair-Method");
      setRepairMethod(method || "qpdf");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      
      setOutputSize(blob.size);
      setOutputUrl(url);
      setOutputFileName(file.name.replace(".pdf", "_repaired.pdf"));
      toast.success("PDF repaired successfully!");
      recordHistory("Repair PDF");
    } catch (error) {
      console.warn("Standard repair failed, attempting client-side Deep Recovery...", error);
      
      try {
        setDeepRecoveryStatus("Standard repair failed. Initiating Deep Recovery...");
        await new Promise((r) => setTimeout(r, 1200));

        setDeepRecoveryStatus("Loading PDF parser in browser...");
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        setDeepRecoveryStatus("Scanning document pages...");
        const arrayBuffer = await file.arrayBuffer();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const loadingTask = (pdfjsLib as any).getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        const totalPages = pdf.numPages;

        if (totalPages === 0) {
          throw new Error("No pages found in this PDF.");
        }

        setDeepRecoveryStatus(`Reconstructing ${totalPages} pages visually...`);
        const { PDFDocument } = await import("pdf-lib");
        const newPdf = await PDFDocument.create();
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Could not create canvas context");

        for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
          setDeepRecoveryStatus(`Reconstructing page ${pageNum} of ${totalPages}...`);
          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale: 2.0 }); // High-quality 2x scale
          
          canvas.height = viewport.height;
          canvas.width = viewport.width;

          const renderContext = {
            canvasContext: ctx,
            viewport: viewport,
            canvas: canvas,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          } as any;

          await page.render(renderContext).promise;
          
          const imgDataUrl = canvas.toDataURL("image/jpeg", 0.92);
          const imgResponse = await fetch(imgDataUrl);
          const imgBytes = await imgResponse.arrayBuffer();
          
          const img = await newPdf.embedJpg(imgBytes);
          const newPage = newPdf.addPage([viewport.width, viewport.height]);
          newPage.drawImage(img, {
            x: 0,
            y: 0,
            width: viewport.width,
            height: viewport.height,
          });
        }

        setDeepRecoveryStatus("Generating rebuilt PDF document...");
        const newPdfBytes = await newPdf.save();
        const blob = new Blob([newPdfBytes as any], { type: "application/pdf" });
        const url = URL.createObjectURL(blob);

        setRepairMethod("deep-recovery");
        setOutputSize(blob.size);
        setOutputUrl(url);
        setOutputFileName(file.name.replace(".pdf", "_repaired.pdf"));
        toast.success("PDF repaired successfully using Deep Recovery!");
        recordHistory("Repair PDF (Deep Recovery)");
      } catch (deepError) {
        console.error("Deep Recovery failed:", deepError);
        toast.error("This PDF is severely damaged (missing critical page data) and cannot be repaired.");
      }
    } finally {
      setIsProcessing(false);
      setDeepRecoveryStatus(null);
    }
  };

  const reset = () => {
    setFile(null);
    setOutputUrl(null);
    setOutputSize(null);
    setRepairMethod(null);
    setDeepRecoveryStatus(null);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in p-4 sm:p-6 lg:p-8">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/dashboard">
          <Button variant="ghost" size="icon" className="rounded-full hover:bg-muted/50">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Wrench className="w-8 h-8 text-yellow-500" />
            Repair PDF
          </h1>
          <p className="text-muted-foreground mt-1">
            Fix and rebuild corrupted, damaged, or unreadable PDF files.
          </p>
        </div>
      </div>

      {!file ? (
        <UploadZone 
          onUpload={handleUpload} 
          maxFiles={1} 
          title="Upload corrupted or damaged PDF"
          description="Drag & drop your PDF file here, and we'll rebuild it"
        />
      ) : isProcessing ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-[20px] p-12 text-center space-y-6 bg-card border border-border shadow-md flex flex-col items-center justify-center min-h-[350px]"
        >
          <div className="relative flex items-center justify-center">
            {/* Outer spinning ring */}
            <div className="w-24 h-24 rounded-full border-4 border-yellow-500/20 border-t-yellow-500 animate-spin" />
            {/* Inner pulsing icon */}
            <Wrench className="w-8 h-8 text-yellow-500 absolute animate-pulse" />
          </div>
          
          <div className="space-y-2 max-w-md">
            <h3 className="text-xl font-semibold text-foreground">
              {deepRecoveryStatus ? "Deep Recovery In Progress" : "Repairing Document"}
            </h3>
            <AnimatePresence mode="wait">
              <motion.p 
                key={deepRecoveryStatus || currentStep}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.2 }}
                className="text-sm text-muted-foreground font-medium h-5"
              >
                {deepRecoveryStatus || PROGRESS_STEPS[currentStep]}
              </motion.p>
            </AnimatePresence>
          </div>
          
          <div className="w-64 bg-secondary h-1.5 rounded-full overflow-hidden relative">
            {deepRecoveryStatus ? (
              <motion.div 
                className="bg-yellow-500 h-full rounded-full absolute left-0" 
                initial={{ width: "30%", x: "-100%" }}
                animate={{ x: "350%" }}
                transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
              />
            ) : (
              <motion.div 
                className="bg-yellow-500 h-full rounded-full" 
                initial={{ width: "5%" }}
                animate={{ 
                  width: `${((currentStep + 1) / PROGRESS_STEPS.length) * 100}%` 
                }}
                transition={{ duration: 0.5 }}
              />
            )}
          </div>
        </motion.div>
      ) : !outputUrl ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-[20px] p-6 sm:p-8 space-y-8 text-center bg-card border border-border shadow-sm"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 bg-secondary border border-border rounded-xl">
            <div className="flex items-center gap-3 text-left min-w-0">
              <Wrench className="w-6 h-6 text-yellow-500 shrink-0" />
              <div className="min-w-0">
                <p className="font-medium truncate text-foreground">{file.name}</p>
                <p className="text-sm text-muted-foreground font-mono">
                  {formatFileSize(file.size)}
                </p>
              </div>
            </div>
            <Button variant="ghost" onClick={reset} className="shrink-0 self-end sm:self-auto">Change File</Button>
          </div>

          <Button 
            className="w-full shadow-lg shadow-yellow-500/10 bg-yellow-600 hover:bg-yellow-500 text-white" 
            size="lg"
            onClick={handleRepair}
          >
            Repair PDF
          </Button>
        </motion.div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-panel rounded-[20px] p-6 sm:p-12 text-center space-y-6 flex flex-col items-center bg-card border border-border shadow-md"
        >
          <div className="w-20 h-20 bg-yellow-500/10 border border-yellow-500/20 rounded-full flex items-center justify-center mb-4">
            <CheckCircle className="w-10 h-10 text-yellow-500" />
          </div>
          
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-foreground">PDF Repaired Successfully!</h2>
            <p className="text-muted-foreground max-w-md mx-auto text-sm">
              We rebuilt the internal structures, cross-reference tables, and streams. The file is now clean and readable.
            </p>
          </div>

          {/* Stats Display */}
          <div className="grid grid-cols-2 gap-4 max-w-md w-full bg-secondary/50 border border-border p-4 rounded-2xl text-sm font-medium mt-4">
            <div className="text-left border-r border-border pr-4">
              <span className="text-muted-foreground block text-xs mb-1">Original Size</span>
              <span className="text-foreground font-mono text-base">{formatFileSize(file.size)}</span>
            </div>
            <div className="text-left pl-4">
              <span className="text-muted-foreground block text-xs mb-1">Repaired Size</span>
              <span className="text-foreground font-mono text-base">{outputSize ? formatFileSize(outputSize) : "N/A"}</span>
            </div>
            {repairMethod && (
              <div className="col-span-2 text-center border-t border-border pt-3 mt-1 text-xs text-muted-foreground font-mono">
                Method used: <span className="text-yellow-500 font-semibold">
                  {repairMethod === "deep-recovery" ? "DEEP RECOVERY (VISUAL REBUILD)" : repairMethod.toUpperCase()}
                </span>
              </div>
            )}
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 mt-8 w-full sm:w-auto">
            <Button 
              size="lg" 
              className="shadow-lg shadow-yellow-500/10 bg-yellow-600 hover:bg-yellow-500 text-white min-w-[220px]"
              render={<a href={outputUrl} download={outputFileName} />}
            >
              <FileDown className="w-5 h-5 mr-2" />
              Download Repaired PDF
            </Button>
            <Button size="lg" variant="outline" onClick={reset}>
              Repair Another
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
