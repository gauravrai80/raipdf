"use client";

import { useState } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Combine } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export default function MergePdfPage() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const handleUpload = async (files: File[]) => {
    if (files.length < 2) {
      toast.error("Please select at least 2 PDF files to merge.");
      return;
    }

    setIsProcessing(true);
    setDownloadUrl(null);
    toast.info("Merging your PDFs...");

    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));
      const response = await fetch("/api/pdf/merge", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
      toast.success("PDFs merged successfully!");
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : undefined;
      toast.error(errorMessage || "Failed to merge PDFs");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-4xl mb-12 text-center animate-fade-in">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-[var(--neon-blue)]/10 text-[var(--neon-blue)] mb-6 shadow-[0_0_20px_rgba(14,165,233,0.2)]">
            <Combine className="h-8 w-8" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">Merge PDF</h1>
          <p className="text-xl text-muted-foreground">
            Combine multiple PDF files into one document instantly.
          </p>
        </div>

        {!downloadUrl ? (
          <UploadZone 
            onUpload={handleUpload} 
            isProcessing={isProcessing}
            title="Select PDF files"
            description="Drag and drop or click to upload."
            maxFiles={20}
          />
        ) : (
          <div className="glass-panel p-12 rounded-3xl text-center max-w-2xl w-full animate-fade-in border-[var(--neon-green)]/30 shadow-[0_0_30px_rgba(34,197,94,0.15)]">
            <h2 className="text-3xl font-bold mb-4">Done!</h2>
            <p className="text-muted-foreground mb-8">Your PDFs have been successfully merged.</p>
            <div className="flex justify-center gap-4">
                <Button size="lg" className="bg-primary text-primary-foreground shadow-[0_0_15px_rgba(14,165,233,0.3)] hover:shadow-[0_0_20px_rgba(14,165,233,0.5)]" render={<a href={downloadUrl} download="merged.pdf" />}>
                  Download Merged PDF
                </Button>
              <Button size="lg" variant="outline" onClick={() => setDownloadUrl(null)} className="glass">
                Merge More
              </Button>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
