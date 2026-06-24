"use client";

import { useState } from "react";
import { UploadZone } from "@/components/upload-zone";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LockOpen, FileDown, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { motion } from "framer-motion";

export default function UnlockPdfPage() {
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

  const handleUnlock = async () => {
    if (!file || !password) {
      toast.error("Please provide both a file and its password.");
      return;
    }

    try {
      setIsProcessing(true);
      
      const formData = new FormData();
      formData.append("file", file);
      formData.append("password", password);

      const response = await fetch("/api/pdf/unlock", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.error || "Failed to unlock PDF");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      
      setOutputUrl(url);
      setOutputFileName(file.name.replace(".pdf", "_unlocked.pdf"));
      toast.success("PDF unlocked successfully!");
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : undefined;
      if (errorMessage && errorMessage.toLowerCase().includes("incorrect password")) {
        toast.error("Incorrect password. Please try again.");
      } else {
        toast.error(errorMessage || "Failed to unlock PDF. Make sure it is a valid encrypted document.");
      }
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
            <LockOpen className="w-8 h-8 text-purple-500" />
            Unlock PDF
          </h1>
          <p className="text-muted-foreground mt-1">
            Remove password security from your PDF file.
          </p>
        </div>
      </div>

      {!file ? (
        <UploadZone 
          onUpload={handleUpload} 
          maxFiles={1} 
          title="Upload protected PDF"
          description="Drag & drop your locked PDF file here"
        />
      ) : !outputUrl ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-3xl p-8 space-y-8"
        >
          <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border/50">
            <div className="flex items-center gap-3">
              <LockOpen className="w-6 h-6 text-purple-500" />
              <div>
                <p className="font-medium">{file.name}</p>
                <p className="text-sm text-muted-foreground">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <Button variant="ghost" onClick={reset}>Change File</Button>
          </div>

          <div className="space-y-4">
            <label className="text-sm font-medium">Document Password</label>
            <Input 
              type="password"
              placeholder="Enter the password to unlock..." 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-background/50 border-muted-foreground/20 focus-visible:ring-purple-500"
            />
          </div>

          <Button 
            className="w-full bg-purple-600 hover:bg-purple-700 text-white" 
            size="lg"
            onClick={handleUnlock}
            disabled={isProcessing || !password}
          >
            {isProcessing ? "Unlocking..." : "Unlock PDF"}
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
          <h2 className="text-2xl font-bold">Your PDF is unlocked!</h2>
          <p className="text-muted-foreground">
            The password security has been permanently removed.
          </p>
          
          <div className="flex gap-4 mt-8">
            <Button 
              size="lg" 
              className="bg-purple-600 hover:bg-purple-700 text-white min-w-[200px]"
              render={<a href={outputUrl} download={outputFileName} />}
            >
              Download Unlocked PDF
            </Button>
            <Button size="lg" variant="outline" onClick={reset}>
              Unlock Another
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
