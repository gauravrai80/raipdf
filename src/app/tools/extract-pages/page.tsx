"use client";

import { useState } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FileOutput, FileDown, ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { motion } from "framer-motion";

export default function ExtractPagesPage() {
  const [file, setFile] = useState<File | null>(null);
  const [pagesStr, setPagesStr] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>("");

  const handleUpload = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
      setOutputUrl(null);
    }
  };

  const handleConvert = async () => {
    if (!file || !pagesStr.trim()) {
      toast.error("Please provide the pages to extract.");
      return;
    }

    try {
      setIsProcessing(true);
      
      const formData = new FormData();
      formData.append("file", file);
      formData.append("pages", pagesStr);

      const response = await fetch("/api/pdf/extract-pages", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      
      setOutputUrl(url);
      setOutputFileName(file.name.replace(/\.[^/.]+$/, "") + "-extracted.pdf");
      toast.success("Pages extracted successfully!");
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : undefined;
      toast.error(errorMessage || "Failed to extract pages.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setPagesStr("");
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
            <FileOutput className="w-8 h-8 text-indigo-500" />
            Extract Pages
          </h1>
          <p className="text-muted-foreground mt-1">
            Pull specific pages out of your PDF to create a new document.
          </p>
        </div>
      </div>

      {!file ? (
        <UploadZone 
          onUpload={handleUpload} 
          maxFiles={1} 
          title="Upload PDF to extract pages from"
          description="Drag & drop your PDF file here"
        />
      ) : !outputUrl ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-3xl p-8 space-y-8"
        >
          <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border/50">
            <div className="flex items-center gap-3 text-left">
              <FileOutput className="w-6 h-6 text-indigo-500" />
              <div>
                <p className="font-medium">{file.name}</p>
                <p className="text-sm text-muted-foreground">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <Button variant="ghost" onClick={reset} disabled={isProcessing}>Change File</Button>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-medium ml-1">Pages to extract</label>
            <Input 
              placeholder="e.g. 1, 3, 5-7" 
              value={pagesStr}
              onChange={(e) => setPagesStr(e.target.value)}
              className="h-12 text-lg"
            />
            <p className="text-xs text-muted-foreground ml-1">
              Separate page numbers with commas, or use a dash for ranges.
            </p>
          </div>

          <Button 
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white" 
            size="lg"
            onClick={handleConvert}
            disabled={isProcessing || !pagesStr.trim()}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Processing...
              </>
            ) : "Extract Pages"}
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
          <h2 className="text-2xl font-bold">Your new PDF is ready!</h2>
          <p className="text-muted-foreground">
            The requested pages have been extracted.
          </p>
          
          <div className="flex gap-4 mt-8">
            <a href={outputUrl} download={outputFileName}>
              <Button 
                size="lg" 
                className="bg-indigo-600 hover:bg-indigo-700 text-white min-w-[200px]"
              >
                Download PDF
              </Button>
            </a>
            <Button size="lg" variant="outline" onClick={reset}>
              Process Another
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
