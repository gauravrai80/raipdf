"use client";

import { useState } from "react";
import { UploadZone } from "@/components/upload-zone";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Scissors, FileDown, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { recordHistory } from "@/lib/utils";

export default function SplitPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [pageRange, setPageRange] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>("");

  const handleUpload = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
      setOutputUrl(null);
    }
  };

  const parsePageRange = (rangeStr: string, maxPages: number): number[] => {
    const pages = new Set<number>();
    const parts = rangeStr.split(",").map(p => p.trim());
    
    for (const part of parts) {
      if (part.includes("-")) {
        const [startStr, endStr] = part.split("-");
        const start = parseInt(startStr);
        const end = parseInt(endStr);
        if (!isNaN(start) && !isNaN(end) && start <= end && start >= 1 && end <= maxPages) {
          for (let i = start; i <= end; i++) {
            pages.add(i);
          }
        }
      } else {
        const page = parseInt(part);
        if (!isNaN(page) && page >= 1 && page <= maxPages) {
          pages.add(page);
        }
      }
    }
    
    return Array.from(pages).sort((a, b) => a - b);
  };

  const handleSplit = async () => {
    if (!file || !pageRange.trim()) {
      toast.error("Please provide a valid page range.");
      return;
    }

    try {
      setIsProcessing(true);
      const { PDFDocument } = await import("pdf-lib");
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const totalPages = pdfDoc.getPageCount();

      const pagesToExtract = parsePageRange(pageRange, totalPages);
      
      if (pagesToExtract.length === 0) {
        toast.error(`Invalid page range. The document has ${totalPages} pages.`);
        setIsProcessing(false);
        return;
      }

      const newPdf = await PDFDocument.create();
      // pdf-lib uses 0-indexed pages
      const copiedPages = await newPdf.copyPages(pdfDoc, pagesToExtract.map(p => p - 1));
      
      copiedPages.forEach((page) => {
        newPdf.addPage(page);
      });

      const pdfBytes = await newPdf.save();
      const blob = new Blob([pdfBytes as unknown as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      
      setOutputUrl(url);
      setOutputFileName(file.name.replace(".pdf", "_split.pdf"));
      toast.success("PDF split successfully!");
      recordHistory("Split PDF");
    } catch (error) {
      console.error(error);
      toast.error("An error occurred while splitting the PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setPageRange("");
    setOutputUrl(null);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/dashboard">
          <Button variant="ghost" size="icon" className="rounded-full hover:bg-muted/50">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Scissors className="w-8 h-8 text-purple-500" />
            Split PDF
          </h1>
          <p className="text-muted-foreground mt-1">
            Extract specific pages from your PDF file.
          </p>
        </div>
      </div>

      {!file ? (
        <UploadZone 
          onUpload={handleUpload} 
          maxFiles={1} 
          title="Upload PDF to split"
          description="Drag & drop your PDF file here"
        />
      ) : !outputUrl ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-[20px] p-8 space-y-8 bg-card border border-border shadow-sm"
        >
          <div className="flex items-center justify-between p-4 bg-secondary border border-border rounded-xl">
            <div className="flex items-center gap-3">
              <Scissors className="w-6 h-6 text-primary" />
              <div>
                <p className="font-medium text-foreground">{file.name}</p>
                <p className="text-sm text-muted-foreground font-mono">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <Button variant="ghost" onClick={reset}>Change File</Button>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">Pages to Extract</label>
            <Input 
              placeholder="e.g. 1-5, 8, 11-13" 
              value={pageRange}
              onChange={(e) => setPageRange(e.target.value)}
              className="bg-card border-input focus-visible:ring-primary h-11"
            />
            <p className="text-xs text-muted-foreground">
              Enter page numbers and/or page ranges separated by commas.
            </p>
          </div>

          <Button 
            className="w-full shadow-lg shadow-primary/10" 
            size="lg"
            onClick={handleSplit}
            disabled={isProcessing || !pageRange.trim()}
          >
            {isProcessing ? "Splitting..." : "Split PDF"}
          </Button>
        </motion.div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-panel rounded-[20px] p-12 text-center space-y-6 flex flex-col items-center bg-card border border-border shadow-md"
        >
          <div className="w-20 h-20 bg-primary/10 border border-primary/10 rounded-full flex items-center justify-center mb-4">
            <FileDown className="w-10 h-10 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">Your PDF is ready!</h2>
          <p className="text-muted-foreground">
            The pages you selected have been successfully extracted.
          </p>
          
          <div className="flex gap-4 mt-8">
            <Button 
              size="lg" 
              className="shadow-lg shadow-primary/10 min-w-[200px]"
              render={<a href={outputUrl} download={outputFileName} />}
            >
              Download Split PDF
            </Button>
            <Button size="lg" variant="outline" onClick={reset}>
              Split Another
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
