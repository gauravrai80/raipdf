"use client";

import { useState } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Combine } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { recordHistory } from "@/lib/utils";
import { SharedToolLayout } from "@/components/shared-tool-layout";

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
      recordHistory("Merge PDF");
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : undefined;
      toast.error(errorMessage || "Failed to merge PDFs");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <SharedToolLayout
      title="Merge PDF"
      description="Combine multiple PDF files into one document instantly."
      icon={Combine}
      iconColor="blue"
    >
      <div className="flex flex-col items-center">
        {!downloadUrl ? (
          <UploadZone 
            onUpload={handleUpload} 
            isProcessing={isProcessing}
            title="Select PDF files"
            description="Drag and drop or click to upload."
            maxFiles={20}
          />
        ) : (
          <div className="glass-panel p-12 rounded-[20px] text-center max-w-2xl w-full animate-fade-in border border-border shadow-md bg-card flex flex-col items-center">
            <h2 className="text-3xl font-bold mb-2 text-foreground">Done!</h2>
            <p className="text-muted-foreground mb-8">Your PDFs have been successfully merged.</p>
            <div className="flex justify-center gap-4 w-full sm:w-auto">
              <Button size="lg" className="shadow-lg shadow-primary/10" render={<a href={downloadUrl} download="merged.pdf" />}>
                Download Merged PDF
              </Button>
              <Button size="lg" variant="outline" onClick={() => setDownloadUrl(null)}>
                Merge More
              </Button>
            </div>
          </div>
        )}
      </div>
    </SharedToolLayout>
  );
}
