"use client";

import { useState, useEffect, useRef } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  PenLine, FileDown, ArrowLeft, Loader2, Save, Trash2, 
  ChevronLeft, ChevronRight, Check, Plus, Upload, Type, Edit3, Sliders
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { recordHistory } from "@/lib/utils";

interface SignatureItem {
  id: string;
  dataUrl: string;
  type: "draw" | "type" | "upload";
}

interface SignaturePlacement {
  id: string;
  signatureId: string;
  dataUrl: string;
  page: number; // 1-indexed
  x: number; // percentage (0 to 100) from left (center of signature)
  y: number; // percentage (0 to 100) from top (center of signature)
  width: number; // percentage of page width
  height: number; // percentage of page height
}

export default function SignPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  
  // PDF states
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [canvasDimensions, setCanvasDimensions] = useState({ width: 0, height: 0 });

  // Placements and signatures library
  const [signatures, setSignatures] = useState<SignatureItem[]>([]);
  const [placements, setPlacements] = useState<SignaturePlacement[]>([]);
  const [selectedPlacementId, setSelectedPlacementId] = useState<string | null>(null);

  // Signature creation modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"draw" | "type" | "upload">("draw");
  
  // Drawing states
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawColor, setDrawColor] = useState("#000000");

  // Typing states
  const [typedName, setTypedName] = useState("");
  const [typedFont, setTypedFont] = useState("'Caveat', cursive");
  const [typedColor, setTypedColor] = useState("#000000");

  // Uploading states
  const [uploadedDataUrl, setUploadedDataUrl] = useState<string | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputFileName, setOutputFileName] = useState("");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  // Load saved signatures from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("raipdf_signatures");
      if (saved) {
        try {
          setSignatures(JSON.parse(saved));
        } catch (e) {
          console.error(e);
        }
      }
    }
  }, []);

  // Save signatures to localStorage when updated
  const saveSignaturesToStorage = (newSigs: SignatureItem[]) => {
    setSignatures(newSigs);
    localStorage.setItem("raipdf_signatures", JSON.stringify(newSigs));
  };

  // Adjust zoom for mobile screens
  useEffect(() => {
    if (typeof window !== "undefined") {
      if (window.innerWidth < 768) {
        setZoom(60);
      }
    }
  }, []);

  // Load PDF with pdfjs-dist
  useEffect(() => {
    if (!file) {
      setPdfDoc(null);
      setNumPages(0);
      setCurrentPage(1);
      setPlacements([]);
      setSelectedPlacementId(null);
      return;
    }

    const loadPdf = async () => {
      try {
        setIsProcessing(true);
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        
        const arrayBuffer = await file.arrayBuffer();
        const loadingTask = (pdfjsLib as any).getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        setPdfDoc(pdf);
        setNumPages(pdf.numPages);
        setCurrentPage(1);
      } catch (error) {
        console.error("Error loading PDF:", error);
        toast.error("Failed to load PDF preview.");
      } finally {
        setIsProcessing(false);
      }
    };

    loadPdf();
  }, [file]);

  // Render page to workspace canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let isMounted = true;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(currentPage);
        const viewport = page.getViewport({ scale: (zoom / 100) * 1.2 });
        const canvas = canvasRef.current;
        if (!canvas || !isMounted) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;
        setCanvasDimensions({ width: viewport.width, height: viewport.height });

        const context = canvas.getContext("2d");
        if (!context) return;

        await page.render({
          canvasContext: context,
          viewport: viewport,
        }).promise;
      } catch (err) {
        console.error("Page render error:", err);
      }
    };

    renderPage();

    return () => {
      isMounted = false;
    };
  }, [pdfDoc, currentPage, zoom]);

  // Clear output url on adjustments
  useEffect(() => {
    setOutputUrl(null);
  }, [placements]);

  const handleUpload = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
      setOutputUrl(null);
    }
  };

  const reset = () => {
    setFile(null);
    setPlacements([]);
    setSelectedPlacementId(null);
    setOutputUrl(null);
  };

  // Drawing Pad Canvas Handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = drawColor;
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearDrawPad = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  // Save Signature from modal
  const handleSaveCreatedSignature = () => {
    let dataUrl = "";

    if (modalTab === "draw") {
      const canvas = drawCanvasRef.current;
      if (!canvas) return;
      
      // Check if canvas is blank
      const buffer = new Uint32Array(
        canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data.buffer
      );
      const isBlank = !buffer.some(color => color !== 0);
      if (isBlank) {
        toast.error("Please draw a signature first.");
        return;
      }
      dataUrl = canvas.toDataURL("image/png");
    } 
    else if (modalTab === "type") {
      if (!typedName.trim()) {
        toast.error("Please type your name.");
        return;
      }
      // Create hidden canvas to render cursive text to PNG
      const canvas = document.createElement("canvas");
      canvas.width = 400;
      canvas.height = 150;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.font = `italic 36px ${typedFont}`;
        ctx.fillStyle = typedColor;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(typedName, canvas.width / 2, canvas.height / 2);
        dataUrl = canvas.toDataURL("image/png");
      }
    } 
    else {
      if (!uploadedDataUrl) {
        toast.error("Please upload a signature image.");
        return;
      }
      dataUrl = uploadedDataUrl;
    }

    const newSig: SignatureItem = {
      id: Math.random().toString(36).substr(2, 9),
      dataUrl,
      type: modalTab,
    };

    const updated = [newSig, ...signatures];
    saveSignaturesToStorage(updated);
    setIsModalOpen(false);
    toast.success("Signature saved to library!");
    
    // Auto-select drawing parameters reset
    setTypedName("");
    setUploadedDataUrl(null);
  };

  // Delete signature from library
  const handleDeleteSignatureFromLib = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = signatures.filter(s => s.id !== id);
    saveSignaturesToStorage(updated);
    toast.success("Signature removed from library");
  };

  // Add signature to current page
  const handlePlaceSignature = (sig: SignatureItem) => {
    const newPlacement: SignaturePlacement = {
      id: Math.random().toString(36).substr(2, 9),
      signatureId: sig.id,
      dataUrl: sig.dataUrl,
      page: currentPage,
      x: 50, // default center
      y: 50,
      width: 25, // percentage page width
      height: 10, // percentage page height
    };
    setPlacements(prev => [...prev, newPlacement]);
    setSelectedPlacementId(newPlacement.id);
  };

  // Drag placement
  const handlePlacementMouseDown = (e: React.MouseEvent | React.TouchEvent, placement: SignaturePlacement) => {
    e.stopPropagation();
    setSelectedPlacementId(placement.id);

    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const clickX = ((clientX - rect.left) / rect.width) * 100;
    const clickY = ((clientY - rect.top) / rect.height) * 100;
    const offsetX = clickX - placement.x;
    const offsetY = clickY - placement.y;

    const handleMouseMove = (moveEvent: MouseEvent | TouchEvent) => {
      if (!canvasRef.current) return;
      const moveRect = canvasRef.current.getBoundingClientRect();
      const mClientX = 'touches' in moveEvent ? moveEvent.touches[0].clientX : (moveEvent as MouseEvent).clientX;
      const mClientY = 'touches' in moveEvent ? moveEvent.touches[0].clientY : (moveEvent as MouseEvent).clientY;
      const mouseX = ((mClientX - moveRect.left) / moveRect.width) * 100;
      const mouseY = ((mClientY - moveRect.top) / moveRect.height) * 100;

      const newX = mouseX - offsetX;
      const newY = mouseY - offsetY;

      // Restrict center to canvas boundary
      const boundedX = Math.max(0, Math.min(100, newX));
      const boundedY = Math.max(0, Math.min(100, newY));

      setPlacements(prev =>
        prev.map(p => (p.id === placement.id ? { ...p, x: boundedX, y: boundedY } : p))
      );
    };

    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.removeEventListener("touchmove", handleMouseMove);
      document.removeEventListener("touchend", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    document.addEventListener("touchmove", handleMouseMove, { passive: false });
    document.addEventListener("touchend", handleMouseUp);
  };

  // Change width/height of selected placement via sidebar sliders
  const handleScaleWidth = (w: number) => {
    if (selectedPlacementId) {
      setPlacements(prev =>
        prev.map(p => p.id === selectedPlacementId ? { ...p, width: w } : p)
      );
    }
  };

  const handleScaleHeight = (h: number) => {
    if (selectedPlacementId) {
      setPlacements(prev =>
        prev.map(p => p.id === selectedPlacementId ? { ...p, height: h } : p)
      );
    }
  };

  const deletePlacement = () => {
    if (selectedPlacementId) {
      setPlacements(prev => prev.filter(p => p.id !== selectedPlacementId));
      setSelectedPlacementId(null);
      toast.success("Signature placement removed");
    }
  };

  // Save/Compile final signed PDF
  const handleExportPdf = async () => {
    if (!file) return;

    try {
      setIsProcessing(true);
      const { PDFDocument } = await import("pdf-lib");
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();

      for (const placement of placements) {
        const pageIdx = placement.page - 1;
        if (pageIdx < 0 || pageIdx >= pages.length) continue;

        const page = pages[pageIdx];
        const { width, height } = page.getSize();

        // Convert base64 dataUrl signature to bytes
        const base64Data = placement.dataUrl.split(",")[1];
        const signatureBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
        
        // Embed signature image (PNG or JPEG)
        const isPng = placement.dataUrl.includes("image/png");
        const signatureImage = isPng
          ? await pdfDoc.embedPng(signatureBytes)
          : await pdfDoc.embedJpg(signatureBytes);

        // Convert page width/height percentage to coordinates
        const sigWidth = (placement.width / 100) * width;
        const sigHeight = (placement.height / 100) * height;
        const x = (placement.x / 100) * width - sigWidth / 2;
        // pdf-lib origin is bottom-left, client canvas origin is top-left
        const y = height - ((placement.y / 100) * height) - sigHeight / 2;

        page.drawImage(signatureImage, {
          x,
          y,
          width: sigWidth,
          height: sigHeight,
        });
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as unknown as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      setOutputUrl(url);
      setOutputFileName(file.name.replace(/\.[^/.]+$/, "") + "-signed.pdf");
      toast.success("PDF signed and ready!");
      recordHistory("Sign PDF");
    } catch (e) {
      console.error(e);
      toast.error("Failed to sign PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-background overflow-hidden relative -mt-16 font-sans z-50">
      {/* Editor Header */}
      <header className="bg-card border-b border-border h-16 flex items-center justify-between px-4 sm:px-6 shrink-0 z-50">
        <div className="flex items-center gap-2 sm:gap-4">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon" className="rounded-full hover:bg-secondary h-9 w-9">
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </Button>
          </Link>
          <div className="h-5 w-px bg-border hidden sm:block"></div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs sm:text-sm font-semibold text-foreground truncate max-w-[120px] sm:max-w-xs font-sans">
              {file ? file.name : "Sign PDF"}
            </span>
            <span className="text-[9px] sm:text-[11px] text-muted-foreground font-mono truncate">
              {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB • Sign Mode` : "Sign PDF documents"}
            </span>
          </div>
        </div>

        {file && (
          <div className="flex items-center gap-2 sm:gap-3">
            <Button variant="outline" size="sm" onClick={reset} disabled={isProcessing}>
              Change File
            </Button>
            {outputUrl ? (
              <a
                href={outputUrl}
                download={outputFileName}
                className="inline-flex items-center justify-center rounded-lg text-xs font-medium bg-primary text-primary-foreground shadow hover:bg-primary/90 h-8 sm:h-9 px-3 sm:px-4 shadow-md shadow-primary/10 gap-1.5 sm:gap-2 font-sans"
              >
                <FileDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>Download Signed PDF</span>
              </a>
            ) : (
              <Button
                onClick={handleExportPdf}
                disabled={isProcessing || placements.length === 0}
                className="shadow-md shadow-primary/10 gap-1.5 sm:gap-2 text-xs h-8 sm:h-9 px-3 sm:px-4"
              >
                {isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Save & Finish</span>
              </Button>
            )}
          </div>
        )}
      </header>

      {!file ? (
        <div className="flex-1 flex items-center justify-center p-8 bg-secondary/30">
          <div className="w-full max-w-2xl text-center space-y-6">
            <h2 className="text-2xl font-bold text-foreground">Upload your document to sign</h2>
            <UploadZone 
              onUpload={handleUpload} 
              maxFiles={1} 
              title="Upload PDF to sign"
              description="Drag and drop or click to upload."
            />
          </div>
        </div>
      ) : (
        <div className="flex-1 flex overflow-hidden relative">
          
          {/* Left Sidebar - Page Previews */}
          <aside className="hidden md:flex w-52 bg-card border-r border-border flex-col shrink-0">
            <div className="p-4 border-b border-border bg-secondary/30 flex justify-between items-center">
              <span className="text-xs font-semibold text-foreground uppercase tracking-wider font-mono font-bold">Pages</span>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {pdfDoc && Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => (
                <div 
                  key={pageNum}
                  onClick={() => {
                    setCurrentPage(pageNum);
                    setSelectedPlacementId(null);
                  }}
                  className={`relative cursor-pointer group rounded-lg p-1 border-2 transition-all ${
                    currentPage === pageNum ? "border-primary bg-primary/5" : "border-transparent hover:border-border"
                  }`}
                >
                  <div className="w-full aspect-[1/1.4] bg-muted/30 rounded flex items-center justify-center border border-border/50 shadow-sm overflow-hidden min-h-[140px]">
                    <PageThumbnail pdfDoc={pdfDoc} pageNum={pageNum} />
                  </div>
                  <p className={`text-center text-[10px] font-mono mt-1 ${
                    currentPage === pageNum ? "font-bold text-primary" : "text-muted-foreground"
                  }`}>
                    Page {pageNum}
                  </p>
                </div>
              ))}
            </div>
          </aside>

          {/* Center Workspace Canvas */}
          <main className="flex-1 bg-secondary/40 flex flex-col relative overflow-hidden">
            {/* Zoom Controls */}
            <div className="h-12 border-b border-border bg-card flex items-center justify-center gap-4 z-30 shrink-0 px-4">
              <div className="flex items-center gap-1 bg-secondary p-1 rounded-lg border border-border">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => setZoom(z => Math.max(z - 10, 40))}
                  className="h-7 w-7 text-muted-foreground hover:text-foreground"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="text-xs font-mono px-2 text-foreground font-semibold">{zoom}%</span>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => setZoom(z => Math.min(z + 10, 180))}
                  className="h-7 w-7 text-muted-foreground hover:text-foreground"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Document Canvas Wrapper */}
            <div className="flex-1 overflow-auto p-8 flex items-start justify-center">
              <div 
                ref={canvasContainerRef}
                className="relative bg-white dark:bg-zinc-950 rounded-lg border border-border shadow-lg overflow-hidden select-none touch-none"
                style={{
                  width: canvasDimensions.width ? `${canvasDimensions.width}px` : "auto",
                  height: canvasDimensions.height ? `${canvasDimensions.height}px` : "auto",
                }}
              >
                <canvas ref={canvasRef} className="block" />
                
                {/* Placed Signatures Layer */}
                {placements
                  .filter(p => p.page === currentPage)
                  .map(p => {
                    const isSelected = selectedPlacementId === p.id;
                    return (
                      <div
                        key={p.id}
                        className={`absolute cursor-move select-none p-0.5 group ${
                          isSelected ? "border-2 border-primary bg-primary/5" : "border border-dashed border-muted-foreground/30 hover:border-primary"
                        }`}
                        style={{
                          left: `${p.x}%`,
                          top: `${p.y}%`,
                          width: `${p.width}%`,
                          height: `${p.height}%`,
                          transform: "translate(-50%, -50%)",
                        }}
                        onMouseDown={(e) => handlePlacementMouseDown(e, p)}
                        onTouchStart={(e) => handlePlacementMouseDown(e, p)}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPlacementId(p.id);
                        }}
                      >
                        <img 
                          src={p.dataUrl} 
                          alt="signature" 
                          className="w-full h-full object-contain pointer-events-none"
                        />
                        {/* Selected signature properties overlay */}
                        {isSelected && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deletePlacement();
                            }}
                            className="absolute -top-3 -right-3 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center shadow z-30"
                            title="Remove placement"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}

                {!pdfDoc && isProcessing && (
                  <div className="w-[600px] h-[800px] flex flex-col items-center justify-center bg-card text-muted-foreground gap-3">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    <span>Rendering PDF pages...</span>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Floating Canvas Navigation Controls */}
            {pdfDoc && (
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-card/95 backdrop-blur border border-border px-4 py-2 rounded-full shadow-lg flex items-center gap-4 z-40 text-sm">
                <button 
                  onClick={() => {
                    setCurrentPage(p => Math.max(1, p - 1));
                    setSelectedPlacementId(null);
                  }}
                  className="text-muted-foreground hover:text-foreground disabled:opacity-50"
                  disabled={currentPage <= 1}
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="font-mono font-bold text-foreground">Page {currentPage} of {numPages}</span>
                <button 
                  onClick={() => {
                    setCurrentPage(p => Math.min(numPages, p + 1));
                    setSelectedPlacementId(null);
                  }}
                  className="text-muted-foreground hover:text-foreground disabled:opacity-50"
                  disabled={currentPage >= numPages}
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </main>

          {/* Right Sidebar - Signatures Control */}
          <aside className="w-[300px] bg-card border-l border-border flex flex-col shrink-0 z-40">
            <div className="p-4 border-b border-border bg-secondary/30 flex justify-between items-center">
              <span className="text-xs font-semibold text-foreground uppercase tracking-wider font-mono">
                Signature Panel
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Placement settings */}
              {selectedPlacementId ? (
                (() => {
                  const pl = placements.find(p => p.id === selectedPlacementId);
                  if (!pl) return null;
                  return (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center bg-secondary/40 p-2.5 rounded-lg border border-border">
                        <span className="text-xs font-semibold font-mono text-muted-foreground uppercase tracking-wider">
                          Resize / Delete
                        </span>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={deletePlacement}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>

                      <div className="space-y-3">
                        <label className="text-[11px] text-muted-foreground flex items-center justify-between">
                          <span>Signature Width</span>
                          <span className="font-mono">{pl.width}%</span>
                        </label>
                        <input 
                          type="range"
                          min="5" 
                          max="80"
                          value={pl.width}
                          onChange={(e) => handleScaleWidth(parseInt(e.target.value))}
                          className="w-full accent-primary"
                        />
                      </div>

                      <div className="space-y-3">
                        <label className="text-[11px] text-muted-foreground flex items-center justify-between">
                          <span>Signature Height</span>
                          <span className="font-mono">{pl.height}%</span>
                        </label>
                        <input 
                          type="range"
                          min="3" 
                          max="40"
                          value={pl.height}
                          onChange={(e) => handleScaleHeight(parseInt(e.target.value))}
                          className="w-full accent-primary"
                        />
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="text-xs text-muted-foreground bg-primary/5 border border-primary/10 p-3 rounded-lg leading-relaxed">
                  Select a signature placement on the page to adjust its scale, or click a signature below to place it.
                </div>
              )}

              <div className="h-px bg-border w-full"></div>

              {/* Signature Library */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider font-mono">
                    My Signatures
                  </span>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="h-7 px-2 text-xs flex items-center gap-1"
                    onClick={() => setIsModalOpen(true)}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create
                  </Button>
                </div>

                {signatures.length === 0 ? (
                  <div className="text-center py-8 border-2 border-dashed border-border rounded-xl flex flex-col items-center gap-2">
                    <PenLine className="w-8 h-8 text-muted-foreground/50" />
                    <p className="text-xs text-muted-foreground">No signatures saved</p>
                    <Button 
                      size="sm" 
                      variant="secondary" 
                      onClick={() => setIsModalOpen(true)}
                      className="mt-1"
                    >
                      Create First Signature
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {signatures.map((sig) => (
                      <div
                        key={sig.id}
                        onClick={() => handlePlaceSignature(sig)}
                        className="relative group border border-border rounded-xl p-3 bg-secondary/10 hover:bg-secondary/30 cursor-pointer flex items-center justify-center min-h-[70px] transition-all hover:border-primary/50"
                      >
                        <img src={sig.dataUrl} alt="Saved signature" className="max-h-[50px] object-contain max-w-[85%]" />
                        <button
                          onClick={(e) => handleDeleteSignatureFromLib(sig.id, e)}
                          className="absolute top-2 right-2 p-1 bg-destructive/10 text-destructive hover:bg-destructive hover:text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Signature Creation Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-card border border-border w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            >
              {/* Modal Header */}
              <div className="p-4 border-b border-border bg-secondary/20 flex justify-between items-center">
                <h3 className="font-semibold text-foreground flex items-center gap-2">
                  <PenLine className="w-5 h-5 text-primary" />
                  Create Signature
                </h3>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="text-muted-foreground hover:text-foreground text-sm font-medium"
                >
                  Close
                </button>
              </div>

              {/* Modal Tabs */}
              <div className="flex border-b border-border bg-secondary/10">
                {(["draw", "type", "upload"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setModalTab(tab)}
                    className={`flex-1 py-3 text-xs font-semibold capitalize flex items-center justify-center gap-1.5 border-b-2 transition-all ${
                      modalTab === tab
                        ? "border-primary text-primary bg-background"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {tab === "draw" && <Edit3 className="w-3.5 h-3.5" />}
                    {tab === "type" && <Type className="w-3.5 h-3.5" />}
                    {tab === "upload" && <Upload className="w-3.5 h-3.5" />}
                    {tab}
                  </button>
                ))}
              </div>

              {/* Tab Contents */}
              <div className="p-6 flex-1 min-h-[220px] flex flex-col justify-center">
                {modalTab === "draw" && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-muted-foreground">Draw inside the box</span>
                      <div className="flex gap-2">
                        {["#000000", "#0F4C81", "#D62246"].map((col) => (
                          <button
                            key={col}
                            onClick={() => setDrawColor(col)}
                            className={`w-5 h-5 rounded-full border transition-all ${
                              drawColor === col ? "border-primary scale-110 shadow-sm" : "border-transparent"
                            }`}
                            style={{ backgroundColor: col }}
                          />
                        ))}
                      </div>
                    </div>
                    
                    <canvas
                      ref={drawCanvasRef}
                      width={440}
                      height={150}
                      className="border border-input rounded-xl bg-secondary/5 cursor-crosshair w-full h-[150px] touch-none block"
                      onMouseDown={startDrawing}
                      onMouseMove={draw}
                      onMouseUp={stopDrawing}
                      onMouseLeave={stopDrawing}
                      onTouchStart={startDrawing}
                      onTouchMove={draw}
                      onTouchEnd={stopDrawing}
                    />

                    <div className="flex justify-end">
                      <Button variant="ghost" size="sm" onClick={clearDrawPad}>
                        Clear pad
                      </Button>
                    </div>
                  </div>
                )}

                {modalTab === "type" && (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] text-muted-foreground">Type your name</label>
                      <Input
                        value={typedName}
                        onChange={(e) => setTypedName(e.target.value)}
                        placeholder="e.g. John Doe"
                        className="h-11 text-base"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[11px] text-muted-foreground font-sans">Font style</label>
                        <select
                          value={typedFont}
                          onChange={(e) => setTypedFont(e.target.value)}
                          className="w-full h-10 border border-input rounded-lg px-2 bg-secondary text-sm text-foreground outline-none focus:border-primary"
                        >
                          <option value="'Caveat', cursive">Caveat (Standard Cursive)</option>
                          <option value="'Brush Script MT', cursive">Brush Script MT</option>
                          <option value="Cursive">System Cursive</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] text-muted-foreground font-sans">Color</label>
                        <div className="flex items-center gap-2 border border-input bg-secondary rounded-lg px-2 py-1 h-10">
                          <input 
                            type="color"
                            value={typedColor}
                            onChange={(e) => setTypedColor(e.target.value)}
                            className="w-6 h-6 border-0 cursor-pointer p-0 bg-transparent shrink-0"
                          />
                          <span className="text-xs font-mono uppercase text-foreground">{typedColor}</span>
                        </div>
                      </div>
                    </div>

                    {/* Preview typed name */}
                    <div className="border border-border bg-secondary/5 p-4 rounded-xl text-center min-h-[60px] flex items-center justify-center">
                      <span 
                        style={{ fontFamily: typedFont, color: typedColor }} 
                        className="text-3xl italic tracking-wide"
                      >
                        {typedName || "Preview"}
                      </span>
                    </div>
                  </div>
                )}

                {modalTab === "upload" && (
                  <div className="space-y-4">
                    <label 
                      htmlFor="sig-image-upload"
                      className="border-2 border-dashed border-border hover:border-primary bg-secondary/5 hover:bg-secondary/15 rounded-xl h-[150px] flex flex-col items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      {uploadedDataUrl ? (
                        <div className="relative w-full h-full p-4 flex items-center justify-center">
                          <img src={uploadedDataUrl} alt="Uploaded signature preview" className="max-h-full object-contain" />
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setUploadedDataUrl(null);
                            }}
                            className="absolute top-2 right-2 p-1 bg-destructive/10 text-destructive rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <Upload className="w-8 h-8 text-muted-foreground/75" />
                          <span className="text-xs font-semibold text-muted-foreground">Upload signature image</span>
                          <span className="text-[10px] text-muted-foreground">PNG transparent backgrounds preferred</span>
                        </>
                      )}
                      <input
                        id="sig-image-upload"
                        type="file"
                        accept="image/png, image/jpeg, image/jpg"
                        className="hidden"
                        onChange={(e) => {
                          const fileList = e.target.files;
                          if (fileList && fileList.length > 0) {
                            const reader = new FileReader();
                            reader.onload = () => {
                              setUploadedDataUrl(reader.result as string);
                            };
                            reader.readAsDataURL(fileList[0]);
                          }
                        }}
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-border bg-secondary/20 flex justify-end gap-3">
                <Button variant="ghost" size="sm" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button size="sm" onClick={handleSaveCreatedSignature}>
                  Save Signature
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Page Thumbnail Component (drawn inside left sidebar)
function PageThumbnail({ pdfDoc, pageNum }: { pdfDoc: any; pageNum: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let isMounted = true;

    const renderThumbnail = async () => {
      try {
        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale: 0.22 });
        const canvas = canvasRef.current;
        if (!canvas || !isMounted) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        const context = canvas.getContext("2d");
        if (!context) return;

        await page.render({
          canvasContext: context,
          viewport: viewport,
        }).promise;
      } catch (err) {
        console.error("Thumbnail render error:", err);
      }
    };

    renderThumbnail();

    return () => {
      isMounted = false;
    };
  }, [pdfDoc, pageNum]);

  return <canvas ref={canvasRef} className="w-full h-full object-contain pointer-events-none" />;
}
