"use client";

import { useState } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImagePlus, FileDown, ArrowLeft, Loader2, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { recordHistory } from "@/lib/utils";

interface ImageInput {
  file: File;
  page: string;
}

export default function AddImagesPage() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [images, setImages] = useState<ImageInput[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>("");

  const handlePdfUpload = (files: File[]) => {
    if (files.length > 0) {
      setPdfFile(files[0]);
      setOutputUrl(null);
    }
  };

  const handleImageUpload = (files: File[]) => {
    const newImages = files.map(file => ({ file, page: "1" }));
    setImages(prev => [...prev, ...newImages]);
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const updateImagePage = (index: number, page: string) => {
    setImages(prev => {
      const newImages = [...prev];
      newImages[index].page = page;
      return newImages;
    });
  };

  const handleProcess = async () => {
    if (!pdfFile || images.length === 0) {
      toast.error("Please provide a PDF and at least one image.");
      return;
    }

    try {
      setIsProcessing(true);
      const { PDFDocument } = await import("pdf-lib");
      
      const pdfBuffer = await pdfFile.arrayBuffer();
      const pdfDoc = await PDFDocument.load(pdfBuffer);
      const totalPages = pdfDoc.getPageCount();

      for (const img of images) {
        let pageNum = parseInt(img.page);
        if (isNaN(pageNum) || pageNum < 1) pageNum = 1;
        if (pageNum > totalPages) pageNum = totalPages;
        
        const page = pdfDoc.getPage(pageNum - 1);
        const { width, height } = page.getSize();
        
        const imageBuffer = await img.file.arrayBuffer();
        let pdfImage;
        
        if (img.file.type === "image/png") {
          pdfImage = await pdfDoc.embedPng(imageBuffer);
        } else if (img.file.type === "image/jpeg" || img.file.type === "image/jpg") {
          pdfImage = await pdfDoc.embedJpg(imageBuffer);
        } else {
          // Fallback/unsupported handling could go here. For now, we try to embed as PNG if not JPG
          try {
             pdfImage = await pdfDoc.embedPng(imageBuffer);
          } catch (e) {
             console.log("Failed to embed as PNG, trying JPG", e);
             pdfImage = await pdfDoc.embedJpg(imageBuffer);
          }
        }

        const imgDims = pdfImage.scale(1);
        
        // Calculate max dimensions (80% of page)
        const maxWidth = width * 0.8;
        const maxHeight = height * 0.8;
        
        // Calculate scale factor
        const scaleX = maxWidth / imgDims.width;
        const scaleY = maxHeight / imgDims.height;
        const scale = Math.min(scaleX, scaleY, 1); // Don't scale up, only down
        
        const finalDims = pdfImage.scale(scale);
        
        // Center the image
        const x = (width - finalDims.width) / 2;
        const y = (height - finalDims.height) / 2;

        page.drawImage(pdfImage, {
          x,
          y,
          width: finalDims.width,
          height: finalDims.height,
        });
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as unknown as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      
      setOutputUrl(url);
      setOutputFileName(pdfFile.name.replace(".pdf", "_with_images.pdf"));
      toast.success("Images added successfully!");
      recordHistory("Add Images to PDF");
    } catch (error) {
      console.error(error);
      toast.error("Failed to add images to PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setPdfFile(null);
    setImages([]);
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
            <ImagePlus className="w-8 h-8 text-blue-500" />
            Add Images to PDF
          </h1>
          <p className="text-muted-foreground mt-1">
            Insert images into your PDF document.
          </p>
        </div>
      </div>

      {!pdfFile ? (
        <UploadZone 
          onUpload={handlePdfUpload} 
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
              <ImagePlus className="w-6 h-6 text-blue-500 shrink-0" />
              <div className="min-w-0">
                <p className="font-medium truncate">{pdfFile.name}</p>
                <p className="text-sm text-muted-foreground">
                  {(pdfFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <Button variant="ghost" onClick={reset} disabled={isProcessing} className="shrink-0 self-end sm:self-auto">Change File</Button>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-lg">Images to Add</h3>
              <div className="relative">
                <Input
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  multiple
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleImageUpload(Array.from(e.target.files));
                    }
                  }}
                  disabled={isProcessing}
                />
                <Button variant="outline" size="sm" className="gap-2">
                  <Plus className="w-4 h-4" /> Add Image
                </Button>
              </div>
            </div>

            {images.length === 0 ? (
              <div className="text-center py-8 bg-muted/20 border border-dashed rounded-xl">
                <p className="text-muted-foreground">No images added yet. Click &quot;Add Image&quot; above.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                <AnimatePresence>
                  {images.map((img, index) => (
                    <motion.div
                      key={`${img.file.name}-${index}`}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 bg-background/50 rounded-xl border shadow-sm"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-10 h-10 bg-muted rounded-md flex items-center justify-center shrink-0 overflow-hidden">
                           <img src={URL.createObjectURL(img.file)} alt="preview" className="object-cover w-full h-full" />
                        </div>
                        <p className="font-medium text-sm truncate" title={img.file.name}>{img.file.name}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <label className="text-sm text-muted-foreground whitespace-nowrap">Page:</label>
                        <Input
                          type="number"
                          min="1"
                          className="w-20"
                          value={img.page}
                          onChange={(e) => updateImagePage(index, e.target.value)}
                          disabled={isProcessing}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => removeImage(index)}
                          disabled={isProcessing}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>

          <Button 
            className="w-full" 
            size="lg"
            onClick={handleProcess}
            disabled={isProcessing || images.length === 0}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Processing...
              </>
            ) : "Add Images to PDF"}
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
            The images have been successfully added to your document.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 mt-8 w-full sm:w-auto">
            <Button 
              size="lg" 
              className="min-w-[200px]"
              render={<a href={outputUrl} download={outputFileName} />}
            >
              Download PDF
            </Button>
            <Button size="lg" variant="outline" onClick={reset}>
              Add More Images
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
