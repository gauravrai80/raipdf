"use client";

import { useState } from "react";
import { UploadZone } from "@/components/upload-zone";
import { RotateCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { recordHistory } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function RotatePdfPage() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [rotation, setRotation] = useState<string>("90");
  const [pages, setPages] = useState<string>("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleUpload = (files: File[]) => {
    if (files.length === 0) return;
    setSelectedFile(files[0]);
    setDownloadUrl(null);
  };

  const handleRotate = async () => {
    if (!selectedFile) {
      toast.error("Please select a PDF file.");
      return;
    }

    setIsProcessing(true);
    setDownloadUrl(null);
    toast.info("Rotating your PDF...");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("rotation", rotation);
      formData.append("pages", pages);
      
      const response = await fetch("/api/pdf/rotate", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
      toast.success("PDF rotated successfully!");
      recordHistory("Rotate PDF");
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : undefined;
      toast.error(errorMessage || "Failed to rotate PDF");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-4xl mb-12 text-center animate-fade-in">
        <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-[var(--neon-blue)]/10 text-[var(--neon-blue)] mb-6 shadow-[0_0_20px_rgba(14,165,233,0.2)]">
          <RotateCw className="h-8 w-8" />
        </div>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">Rotate PDF</h1>
        <p className="text-xl text-muted-foreground">
          Rotate PDF pages clockwise or counterclockwise.
        </p>
      </div>

      {!downloadUrl ? (
        <div className="w-full max-w-2xl">
          {!selectedFile ? (
            <UploadZone
              onUpload={handleUpload}
              isProcessing={isProcessing}
              title="Select PDF file"
              description="Drag and drop or click to upload."
              maxFiles={1}
            />
          ) : (
            <div className="glass-panel p-8 rounded-[20px] border border-border shadow-md bg-card animate-fade-in">
              <div className="mb-6">
                <p className="text-sm font-medium mb-2">Selected file:</p>
                <p className="text-muted-foreground truncate">{selectedFile.name}</p>
              </div>

              <Tabs defaultValue="all" className="mb-6">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="all">All Pages</TabsTrigger>
                  <TabsTrigger value="specific">Specific Pages</TabsTrigger>
                </TabsList>
                <TabsContent value="all" className="pt-4">
                  <p className="text-muted-foreground text-sm">Will rotate all pages in the PDF.</p>
                </TabsContent>
                <TabsContent value="specific" className="pt-4 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="pages">Pages to rotate</Label>
                    <Input
                      id="pages"
                      placeholder="e.g. 1, 3, 5-7"
                      value={pages}
                      onChange={(e) => setPages(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Use commas for individual pages and hyphens for ranges.
                    </p>
                  </div>
                </TabsContent>
              </Tabs>

              <div className="space-y-4 mb-8">
                <Label>Rotation Angle</Label>
                <div className="grid grid-cols-3 gap-4">
                  {["90", "180", "270"].map((angle) => (
                    <Button
                      key={angle}
                      variant={rotation === angle ? "default" : "outline"}
                      onClick={() => setRotation(angle)}
                      type="button"
                    >
                      {angle}°
                    </Button>
                  ))}
                </div>
              </div>

              <div className="flex gap-4">
                <Button
                  size="lg"
                  className="flex-1 shadow-lg shadow-primary/10"
                  onClick={handleRotate}
                  disabled={isProcessing}
                >
                  Rotate PDF
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => setSelectedFile(null)}
                  disabled={isProcessing}
                >
                  Choose Another File
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="glass-panel p-12 rounded-[20px] text-center max-w-2xl w-full animate-fade-in border border-border shadow-md bg-card flex flex-col items-center">
          <h2 className="text-3xl font-bold mb-2 text-foreground">Done!</h2>
          <p className="text-muted-foreground mb-8">Your PDF has been successfully rotated.</p>
          <div className="flex justify-center gap-4 w-full sm:w-auto">
            <Button
              size="lg"
              className="shadow-lg shadow-primary/10"
              render={<a href={downloadUrl} download={`${selectedFile?.name.replace(/\.[^/.]+$/, "")}-rotated.pdf`} />}
            >
              Download Rotated PDF
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                setDownloadUrl(null);
                setSelectedFile(null);
              }}
            >
              Rotate Another
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
