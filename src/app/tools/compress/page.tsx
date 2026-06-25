"use client";

import { useState } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { Minimize, FileDown, ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { recordHistory } from "@/lib/utils";

export default function CompressPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>("");
  const [compressionRatio, setCompressionRatio] = useState<number | null>(null);

  const handleUpload = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
      setOutputUrl(null);
      setCompressionRatio(null);
    }
  };

  const handleCompress = async () => {
    if (!file) return;

    try {
      setIsProcessing(true);
      
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/pdf/compress", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      
      const ratio = ((file.size - blob.size) / file.size) * 100;
      setCompressionRatio(Math.max(0, ratio));

      setOutputUrl(url);
      setOutputFileName(file.name.replace(".pdf", "_compressed.pdf"));
      toast.success("PDF compressed successfully!");
      recordHistory("Compress PDF");
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : undefined;
      toast.error(errorMessage || "Failed to compress PDF. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setOutputUrl(null);
    setCompressionRatio(null);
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
            <Minimize className="w-8 h-8 text-green-500" />
            Compress PDF
          </h1>
          <p className="text-muted-foreground mt-1">
            Reduce file size while optimizing for maximal PDF quality.
          </p>
        </div>
      </div>

      {!file ? (
        <UploadZone 
          onUpload={handleUpload} 
          maxFiles={1} 
          title="Upload PDF to compress"
          description="Drag & drop your PDF file here"
        />
      ) : !outputUrl ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-[20px] p-6 sm:p-8 space-y-8 text-center bg-card border border-border shadow-sm"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 bg-secondary border border-border rounded-xl">
            <div className="flex items-center gap-3 text-left min-w-0">
              <Minimize className="w-6 h-6 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="font-medium truncate text-foreground">{file.name}</p>
                <p className="text-sm text-muted-foreground font-mono">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <Button variant="ghost" onClick={reset} disabled={isProcessing} className="shrink-0 self-end sm:self-auto">Change File</Button>
          </div>

          <Button 
            className="w-full shadow-lg shadow-primary/10" 
            size="lg"
            onClick={handleCompress}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Compressing PDF...
              </>
            ) : "Compress PDF"}
          </Button>
        </motion.div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-panel rounded-[20px] p-6 sm:p-12 text-center space-y-6 flex flex-col items-center bg-card border border-border shadow-md"
        >
          <div className="w-20 h-20 bg-primary/10 border border-primary/10 rounded-full flex items-center justify-center mb-4">
            <FileDown className="w-10 h-10 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">Your PDF is ready!</h2>
          <p className="text-muted-foreground">
            The file has been successfully compressed.
            {compressionRatio !== null && (
              <span className="block mt-2 font-semibold text-primary">
                You saved {compressionRatio.toFixed(1)}% of space!
              </span>
            )}
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 mt-8 w-full sm:w-auto">
            <Button 
              size="lg" 
              className="shadow-lg shadow-primary/10 min-w-[200px]"
              render={<a href={outputUrl} download={outputFileName} />}
            >
              Download Compressed PDF
            </Button>
            <Button size="lg" variant="outline" onClick={reset}>
              Compress Another
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
