"use client";

import { useState } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FileLock2, FileDown, ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { motion } from "framer-motion";

export default function ProtectPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>("");

  const handleUpload = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
      setOutputUrl(null);
    }
  };

  const handleProtect = async () => {
    if (!file || !password) {
      toast.error("Please provide both a file and a password.");
      return;
    }

    try {
      setIsProcessing(true);
      
      const formData = new FormData();
      formData.append("file", file);
      formData.append("password", password);

      const response = await fetch("/api/pdf/protect", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      
      setOutputUrl(url);
      setOutputFileName(file.name.replace(".pdf", "_protected.pdf"));
      toast.success("PDF protected successfully!");
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : undefined;
      toast.error(errorMessage || "Failed to protect PDF. Ensure QPDF is installed.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setPassword("");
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
            <FileLock2 className="w-8 h-8 text-blue-500" />
            Protect PDF
          </h1>
          <p className="text-muted-foreground mt-1">
            Encrypt your PDF with a password to prevent unauthorized access.
          </p>
        </div>
      </div>

      {!file ? (
        <UploadZone 
          onUpload={handleUpload} 
          maxFiles={1} 
          title="Upload PDF to protect"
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
              <FileLock2 className="w-6 h-6 text-blue-500" />
              <div>
                <p className="font-medium">{file.name}</p>
                <p className="text-sm text-muted-foreground">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <Button variant="ghost" onClick={reset} disabled={isProcessing}>Change File</Button>
          </div>

          <div className="space-y-4">
            <label className="text-sm font-medium">Set Password</label>
            <Input 
              type="password"
              placeholder="Enter a secure password..." 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-background/50 border-muted-foreground/20 focus-visible:ring-blue-500"
            />
            <p className="text-xs text-muted-foreground">
              This password will be required to open and read the document.
            </p>
          </div>

          <Button 
            className="w-full bg-blue-600 hover:bg-blue-700 text-white" 
            size="lg"
            onClick={handleProtect}
            disabled={isProcessing || !password}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Encrypting PDF...
              </>
            ) : "Protect PDF"}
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
          <h2 className="text-2xl font-bold">Your PDF is protected!</h2>
          <p className="text-muted-foreground">
            The document is now encrypted and requires the password to open.
          </p>
          
          <div className="flex gap-4 mt-8">
            <Button 
              size="lg" 
              className="bg-blue-600 hover:bg-blue-700 text-white min-w-[200px]"
              render={<a href={outputUrl} download={outputFileName} />}
            >
              Download Protected PDF
            </Button>
            <Button size="lg" variant="outline" onClick={reset}>
              Protect Another
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
