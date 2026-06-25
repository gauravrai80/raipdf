"use client";

import { useState, useRef } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { FileImage, FileDown, ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { recordHistory } from "@/lib/utils";

export default function PdfToJpgPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleUpload = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
      setOutputUrl(null);
    }
  };

  const handleConvert = async () => {
    if (!file) return;

    try {
      setIsProcessing(true);
      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      const { default: JSZip } = await import("jszip");

      const arrayBuffer = await file.arrayBuffer();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const loadingTask = (pdfjsLib as any).getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      const totalPages = pdf.numPages;
      const zip = new JSZip();

      const canvas = canvasRef.current;
      if (!canvas) throw new Error("Canvas not found");
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not get canvas context");

      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale: 2.0 }); // High quality scale
        
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        const renderContext = {
          canvasContext: ctx,
          viewport: viewport,
          canvas: canvas,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any;

        await page.render(renderContext).promise;
        
        // Convert to JPG
        const imgData = canvas.toDataURL("image/jpeg", 0.9);
        const base64Data = imgData.replace(/^data:image\/jpeg;base64,/, "");
        
        zip.file(`page_${pageNum}.jpg`, base64Data, { base64: true });
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      
      setOutputUrl(url);
      setOutputFileName(file.name.replace(".pdf", "_images.zip"));
      toast.success("PDF converted to JPGs successfully!");
      recordHistory("PDF to JPG");
    } catch (error) {
      console.error(error);
      toast.error("Failed to convert PDF. Ensure it is a valid document.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setOutputUrl(null);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in relative">
      <canvas ref={canvasRef} className="hidden" />

      <div className="flex items-center gap-4 mb-8">
        <Link href="/dashboard">
          <Button variant="ghost" size="icon" className="rounded-full hover:bg-muted/50">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <FileImage className="w-8 h-8 text-red-500" />
            PDF to JPG
          </h1>
          <p className="text-muted-foreground mt-1">
            Convert every page of your PDF into high-quality JPG images.
          </p>
        </div>
      </div>

      {!file ? (
        <UploadZone 
          onUpload={handleUpload} 
          maxFiles={1} 
          title="Upload PDF to convert"
          description="Drag & drop your PDF file here"
        />
      ) : !outputUrl ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-3xl p-8 space-y-8 text-center"
        >
          <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border/50">
            <div className="flex items-center gap-3 text-left">
              <FileImage className="w-6 h-6 text-red-500" />
              <div>
                <p className="font-medium">{file.name}</p>
                <p className="text-sm text-muted-foreground">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <Button variant="ghost" onClick={reset} disabled={isProcessing}>Change File</Button>
          </div>

          <Button 
            className="w-full bg-red-600 hover:bg-red-700 text-white" 
            size="lg"
            onClick={handleConvert}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Converting Pages...
              </>
            ) : "Convert to JPG"}
          </Button>
        </motion.div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-panel rounded-3xl p-12 text-center space-y-6 flex flex-col items-center"
        >
          <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mb-4">
            <FileDown className="w-10 h-10 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold">Your ZIP file is ready!</h2>
          <p className="text-muted-foreground">
            All pages have been successfully extracted as JPG images.
          </p>
          
          <div className="flex gap-4 mt-8">
            <a href={outputUrl} download={outputFileName}>
              <Button 
                size="lg" 
                className="bg-red-600 hover:bg-red-700 text-white min-w-[200px]"
              >
                Download Images (ZIP)
              </Button>
            </a>
            <Button size="lg" variant="outline" onClick={reset}>
              Convert Another
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
