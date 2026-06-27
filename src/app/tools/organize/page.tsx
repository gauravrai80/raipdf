"use client";

import { useState, useRef, useEffect } from "react";
import { UploadZone } from "@/components/upload-zone";
import { GripVertical, Trash2, RotateCcw, Layout } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { recordHistory } from "@/lib/utils";
import { motion } from "framer-motion";

interface PageData {
  index: number;
  thumbnail: string;
}

export default function OrganizePdfPage() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageData[]>([]);
  const [pageOrder, setPageOrder] = useState<number[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const handleUpload = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setSelectedFile(file);
    setDownloadUrl(null);
    await loadPdf(file);
  };

  const loadPdf = async (file: File) => {
    try {
      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

      const arrayBuffer = await file.arrayBuffer();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const loadingTask = (pdfjsLib as any).getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      const totalPages = pdf.numPages;

      const canvas = canvasRef.current;
      if (!canvas) throw new Error("Canvas not found");
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not get canvas context");

      const newPages: PageData[] = [];

      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale: 0.5 });

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        const renderContext = {
          canvasContext: ctx,
          viewport: viewport,
          canvas: canvas,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any;

        await page.render(renderContext).promise;
        const thumbnail = canvas.toDataURL("image/png");
        newPages.push({ index: pageNum - 1, thumbnail });
      }

      setPages(newPages);
      setPageOrder(newPages.map((_, i) => i));
    } catch (error) {
      console.error(error);
      toast.error("Failed to load PDF.");
    }
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === dropIndex) return;

    const newPageOrder = [...pageOrder];
    const [movedItem] = newPageOrder.splice(dragIndex, 1);
    newPageOrder.splice(dropIndex, 0, movedItem);

    setPageOrder(newPageOrder);
    setDragIndex(null);
  };

  const deletePage = (index: number) => {
    const newPageOrder = [...pageOrder];
    newPageOrder.splice(index, 1);
    setPageOrder(newPageOrder);
  };

  const resetOrder = () => {
    setPageOrder(pages.map((_, i) => i));
  };

  const handleOrganize = async () => {
    if (!selectedFile || pageOrder.length === 0) {
      toast.error("Please select a PDF file and keep at least one page.");
      return;
    }

    setIsProcessing(true);
    setDownloadUrl(null);
    toast.info("Organizing your PDF...");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("pageOrder", JSON.stringify(pageOrder));

      const response = await fetch("/api/pdf/organize", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
      toast.success("PDF organized successfully!");
      recordHistory("Organize PDF");
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : undefined;
      toast.error(errorMessage || "Failed to organize PDF");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      <canvas ref={canvasRef} className="hidden" />
      <div className="w-full max-w-4xl mb-12 text-center animate-fade-in">
        <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-[var(--neon-blue)]/10 text-[var(--neon-blue)] mb-6 shadow-[0_0_20px_rgba(14,165,233,0.2)]">
          <Layout className="h-8 w-8" />
        </div>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">Organize PDF</h1>
        <p className="text-xl text-muted-foreground">
          Reorder, delete, and organize PDF pages with drag and drop.
        </p>
      </div>

      {!downloadUrl ? (
        <div className="w-full max-w-4xl">
          {!selectedFile ? (
            <UploadZone
              onUpload={handleUpload}
              isProcessing={isProcessing}
              title="Select PDF file"
              description="Drag and drop or click to upload."
              maxFiles={1}
            />
          ) : (
            <div className="space-y-6">
              <div className="glass-panel p-6 rounded-[20px] border border-border shadow-md bg-card animate-fade-in">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <p className="text-sm font-medium">Selected file:</p>
                    <p className="text-muted-foreground truncate">{selectedFile.name}</p>
                  </div>
                  <div className="flex gap-3">
                    <Button variant="outline" size="sm" onClick={resetOrder} disabled={isProcessing}>
                      <RotateCcw className="w-4 h-4 mr-2" />
                      Reset Order
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setSelectedFile(null)} disabled={isProcessing}>
                      Choose Another
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mb-8">
                  {pageOrder.map((pageIndex, displayIndex) => {
                    const page = pages.find((p) => p.index === pageIndex);
                    if (!page) return null;
                    return (
                      <motion.div
                        key={`${pageIndex}-${displayIndex}`}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="relative group"
                        draggable
                        onDragStart={(e) => handleDragStart(e as unknown as React.DragEvent, displayIndex)}
                        onDragOver={(e) => handleDragOver(e as unknown as React.DragEvent)}
                        onDrop={(e) => handleDrop(e as unknown as React.DragEvent, displayIndex)}
                      >
                        <div className="relative border rounded-lg overflow-hidden bg-muted shadow-sm cursor-move">
                          <div className="absolute top-2 left-2 right-2 flex justify-between items-start opacity-0 group-hover:opacity-100 transition-opacity z-10">
                            <div className="bg-background/80 backdrop-blur-sm rounded-md p-1">
                              <GripVertical className="w-4 h-4 text-muted-foreground" />
                            </div>
                            <Button
                              variant="destructive"
                              size="icon"
                              className="h-7 w-7"
                              onClick={(e) => {
                                e.stopPropagation();
                                deletePage(displayIndex);
                              }}
                              disabled={isProcessing}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                          <img
                            src={page.thumbnail}
                            alt={`Page ${pageIndex + 1}`}
                            className="w-full"
                          />
                          <div className="absolute bottom-0 left-0 right-0 bg-background/80 backdrop-blur-sm py-1 px-2 text-center">
                            <span className="text-xs font-medium">Page {displayIndex + 1}</span>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                <Button
                  size="lg"
                  className="w-full shadow-lg shadow-primary/10"
                  onClick={handleOrganize}
                  disabled={isProcessing || pageOrder.length === 0}
                >
                  Organize PDF
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="glass-panel p-12 rounded-[20px] text-center max-w-2xl w-full animate-fade-in border border-border shadow-md bg-card flex flex-col items-center">
          <h2 className="text-3xl font-bold mb-2 text-foreground">Done!</h2>
          <p className="text-muted-foreground mb-8">Your PDF has been successfully organized.</p>
          <div className="flex justify-center gap-4 w-full sm:w-auto">
            <Button
              size="lg"
              className="shadow-lg shadow-primary/10"
              render={<a href={downloadUrl} download={`${selectedFile?.name.replace(/\.[^/.]+$/, "")}-organized.pdf`} />}
            >
              Download Organized PDF
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                setDownloadUrl(null);
                setSelectedFile(null);
                setPages([]);
                setPageOrder([]);
              }}
            >
              Organize Another
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
