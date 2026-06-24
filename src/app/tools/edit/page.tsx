"use client";

import { useState } from "react";
import { UploadZone } from "@/components/upload-zone";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Type, FileDown, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { motion } from "framer-motion";

export default function EditPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [xPos, setXPos] = useState("50");
  const [yPos, setYPos] = useState("50");
  const [isProcessing, setIsProcessing] = useState(false);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>("");

  const handleUpload = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
      setOutputUrl(null);
    }
  };

  const handleEdit = async () => {
    if (!file || !text) {
      toast.error("Please provide a file and text to add.");
      return;
    }

    try {
      setIsProcessing(true);
      const { PDFDocument, rgb, StandardFonts } = await import("pdf-lib");
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
      
      const pages = pdfDoc.getPages();
      const firstPage = pages[0];
      const { width, height } = firstPage.getSize();

      const x = (parseFloat(xPos) / 100) * width;
      // Invert Y because pdf-lib origin is bottom-left, but CSS is top-left
      const y = height - ((parseFloat(yPos) / 100) * height);

      firstPage.drawText(text, {
        x: x,
        y: y,
        size: 24,
        font: helveticaFont,
        color: rgb(0, 0, 0),
      });

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as unknown as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      
      setOutputUrl(url);
      setOutputFileName(file.name.replace(".pdf", "_edited.pdf"));
      toast.success("Text added to PDF successfully!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to edit PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setText("");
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
            <Type className="w-8 h-8 text-yellow-500" />
            Edit PDF
          </h1>
          <p className="text-muted-foreground mt-1">
            Add custom text annotations to the first page of your PDF.
          </p>
        </div>
      </div>

      {!file ? (
        <UploadZone 
          onUpload={handleUpload} 
          maxFiles={1} 
          title="Upload PDF to edit"
          description="Drag & drop your PDF file here"
        />
      ) : !outputUrl ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-3xl p-8 space-y-8"
        >
          <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border/50">
            <div className="flex items-center gap-3">
              <Type className="w-6 h-6 text-yellow-500" />
              <div>
                <p className="font-medium">{file.name}</p>
                <p className="text-sm text-muted-foreground">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <Button variant="ghost" onClick={reset}>Change File</Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4 md:col-span-2">
              <label className="text-sm font-medium">Text to Add</label>
              <Input 
                placeholder="Enter text here..." 
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="bg-background/50"
              />
            </div>
            
            <div className="space-y-4">
              <label className="text-sm font-medium">Horizontal Position (%)</label>
              <Input 
                type="number"
                min="0" max="100"
                value={xPos}
                onChange={(e) => setXPos(e.target.value)}
                className="bg-background/50"
              />
              <p className="text-xs text-muted-foreground">0 = Left edge, 100 = Right edge</p>
            </div>

            <div className="space-y-4">
              <label className="text-sm font-medium">Vertical Position (%)</label>
              <Input 
                type="number"
                min="0" max="100"
                value={yPos}
                onChange={(e) => setYPos(e.target.value)}
                className="bg-background/50"
              />
              <p className="text-xs text-muted-foreground">0 = Top edge, 100 = Bottom edge</p>
            </div>
          </div>

          <Button 
            className="w-full bg-yellow-600 hover:bg-yellow-700 text-white" 
            size="lg"
            onClick={handleEdit}
            disabled={isProcessing || !text}
          >
            {isProcessing ? "Adding text..." : "Add Text & Save PDF"}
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
          <h2 className="text-2xl font-bold">Your PDF is edited!</h2>
          <p className="text-muted-foreground">
            The text has been successfully added to the document.
          </p>
          
          <div className="flex gap-4 mt-8">
            <Button 
              size="lg" 
              className="bg-yellow-600 hover:bg-yellow-700 text-white min-w-[200px]"
              render={<a href={outputUrl} download={outputFileName} />}
            >
              Download Edited PDF
            </Button>
            <Button size="lg" variant="outline" onClick={reset}>
              Edit Another
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
