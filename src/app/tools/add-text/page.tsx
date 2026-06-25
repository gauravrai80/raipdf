"use client";

import { useState } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Type, FileDown, ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { recordHistory } from "@/lib/utils";

export default function AddTextPage() {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [pageNum, setPageNum] = useState("1");
  const [xPos, setXPos] = useState("50");
  const [yPos, setYPos] = useState("700");
  const [fontSize, setFontSize] = useState("16");
  const [colorHex, setColorHex] = useState("#000000");

  const [isProcessing, setIsProcessing] = useState(false);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>("");

  const handleUpload = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
      setOutputUrl(null);
    }
  };

  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16) / 255,
      g: parseInt(result[2], 16) / 255,
      b: parseInt(result[3], 16) / 255
    } : { r: 0, g: 0, b: 0 };
  };

  const handleProcess = async () => {
    if (!file || !text.trim()) {
      toast.error("Please provide a PDF and text.");
      return;
    }

    try {
      setIsProcessing(true);
      const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
      
      const pdfBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(pdfBuffer);
      const totalPages = pdfDoc.getPageCount();

      let pNum = parseInt(pageNum);
      if (isNaN(pNum) || pNum < 1) pNum = 1;
      if (pNum > totalPages) pNum = totalPages;

      const page = pdfDoc.getPage(pNum - 1);
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      
      const color = hexToRgb(colorHex);

      page.drawText(text, {
        x: parseInt(xPos) || 50,
        y: parseInt(yPos) || 700,
        size: parseInt(fontSize) || 16,
        font: font,
        color: rgb(color.r, color.g, color.b),
      });

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as unknown as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      
      setOutputUrl(url);
      setOutputFileName(file.name.replace(".pdf", "_with_text.pdf"));
      toast.success("Text added successfully!");
      recordHistory("Add Text to PDF");
    } catch (error) {
      console.error(error);
      toast.error("Failed to add text to PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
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
            <Type className="w-8 h-8 text-cyan-500" />
            Add Text to PDF
          </h1>
          <p className="text-muted-foreground mt-1">
            Insert text into your PDF document at specific coordinates.
          </p>
        </div>
      </div>

      {!file ? (
        <UploadZone 
          onUpload={handleUpload} 
          maxFiles={1} 
          title="Upload PDF document"
          description="Drag & drop your PDF file here"
        />
      ) : !outputUrl ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-3xl p-6 sm:p-8 space-y-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 bg-muted/30 rounded-xl border border-border/50">
            <div className="flex items-center gap-3 text-left min-w-0">
              <Type className="w-6 h-6 text-cyan-500 shrink-0" />
              <div className="min-w-0">
                <p className="font-medium truncate">{file.name}</p>
                <p className="text-sm text-muted-foreground">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <Button variant="ghost" onClick={reset} disabled={isProcessing} className="shrink-0 self-end sm:self-auto">Change File</Button>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Text Content</label>
              <Input
                placeholder="Enter text here..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={isProcessing}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
               <div className="space-y-2">
                 <label className="text-sm font-medium">Page</label>
                 <Input
                   type="number"
                   min="1"
                   value={pageNum}
                   onChange={(e) => setPageNum(e.target.value)}
                   disabled={isProcessing}
                 />
               </div>
               <div className="space-y-2">
                 <label className="text-sm font-medium">X Pos</label>
                 <Input
                   type="number"
                   value={xPos}
                   onChange={(e) => setXPos(e.target.value)}
                   disabled={isProcessing}
                 />
               </div>
               <div className="space-y-2">
                 <label className="text-sm font-medium">Y Pos</label>
                 <Input
                   type="number"
                   value={yPos}
                   onChange={(e) => setYPos(e.target.value)}
                   disabled={isProcessing}
                 />
               </div>
               <div className="space-y-2">
                 <label className="text-sm font-medium">Size</label>
                 <Input
                   type="number"
                   min="1"
                   value={fontSize}
                   onChange={(e) => setFontSize(e.target.value)}
                   disabled={isProcessing}
                 />
               </div>
               <div className="space-y-2">
                 <label className="text-sm font-medium">Color</label>
                 <div className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-within:ring-1 focus-within:ring-ring disabled:cursor-not-allowed disabled:opacity-50">
                    <input
                      type="color"
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value)}
                      disabled={isProcessing}
                      className="w-full h-full p-0 border-none bg-transparent cursor-pointer"
                    />
                 </div>
               </div>
            </div>
          </div>

          <Button 
            className="w-full bg-cyan-600 hover:bg-cyan-700 text-white" 
            size="lg"
            onClick={handleProcess}
            disabled={isProcessing || !text.trim()}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Processing...
              </>
            ) : "Add Text to PDF"}
          </Button>
        </motion.div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-panel rounded-3xl p-6 sm:p-12 text-center space-y-6 flex flex-col items-center"
        >
          <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mb-4">
            <FileDown className="w-10 h-10 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold">Your PDF is ready!</h2>
          <p className="text-muted-foreground">
            The text has been successfully added to your document.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 mt-8 w-full sm:w-auto">
            <Button 
              size="lg" 
              className="bg-cyan-600 hover:bg-cyan-700 text-white min-w-[200px]"
              render={<a href={outputUrl} download={outputFileName} />}
            >
              Download PDF
            </Button>
            <Button size="lg" variant="outline" onClick={reset}>
              Add More Text
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
