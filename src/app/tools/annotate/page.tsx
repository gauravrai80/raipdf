"use client";

import { useState, useEffect, useRef } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { 
  ArrowLeft, 
  MousePointerClick, 
  Highlighter, 
  Underline, 
  Strikethrough,
  ZoomIn, 
  ZoomOut,
  Save, 
  Download,
  ChevronLeft, 
  ChevronRight, 
  Loader2
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { recordHistory } from "@/lib/utils";


interface Annotation {
  id: string;
  type: "highlight" | "underline" | "strikeout";
  page: number; // 1-indexed
  x: number; // percentage from left
  y: number; // percentage from top
  width: number; // percentage width
  height: number; // percentage height
  color: string;
}

export default function AnnotatePdfPage() {
  const [file, setFile] = useState<File | null>(null);
  
  // PDF states
  const [pdfDoc, setPdfDoc] = useState<unknown>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(100);
  const [canvasDimensions, setCanvasDimensions] = useState({ width: 0, height: 0 });
  
  // Editor tool states
  const [activeTool, setActiveTool] = useState<"select" | "highlight" | "underline" | "strikeout">("highlight");
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [currentColor, setCurrentColor] = useState("#ffeb3b");
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPosition, setStartPosition] = useState({ x: 0, y: 0 });
  const [tempAnnotation, setTempAnnotation] = useState<Partial<Annotation> | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const handleUpload = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
      setOutputUrl(null);
    }
  };

  const reset = () => {
    setFile(null);
    setPdfDoc(null);
    setNumPages(0);
    setCurrentPage(1);
    setAnnotations([]);
    setSelectedAnnotationId(null);
    setOutputUrl(null);
  };

  const getCanvasPosition = (e: React.MouseEvent | React.TouchEvent) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * 100,
      y: ((clientY - rect.top) / rect.height) * 100,
    };
  };

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (activeTool === "select") return;
    
    e.preventDefault();
    setIsDrawing(true);
    const pos = getCanvasPosition(e);
    setStartPosition(pos);
    setTempAnnotation({
      type: activeTool,
      page: currentPage,
      x: pos.x,
      y: pos.y,
      width: 0,
      height: 0,
      color: currentColor,
    });
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !tempAnnotation) return;
    
    e.preventDefault();
    const pos = getCanvasPosition(e);
    const width = pos.x - startPosition.x;
    const height = pos.y - startPosition.y;
    
    setTempAnnotation({
      ...tempAnnotation,
      x: width >= 0 ? startPosition.x : pos.x,
      y: height >= 0 ? startPosition.y : pos.y,
      width: Math.abs(width),
      height: Math.abs(height),
    });
  };

  const handleEnd = () => {
    if (!isDrawing || !tempAnnotation) {
      setIsDrawing(false);
      setTempAnnotation(null);
      return;
    }
    
    if (tempAnnotation && typeof tempAnnotation.width === 'number' && tempAnnotation.width > 1 && typeof tempAnnotation.height === 'number' && tempAnnotation.height > 1) {
      const newAnnotation: Annotation = {
        id: Math.random().toString(36).substr(2, 9),
        ...tempAnnotation,
      } as Annotation;
      setAnnotations((prev) => [...prev, newAnnotation]);
      setOutputUrl(null); // Clear output url when annotations change
    }
    
    setIsDrawing(false);
    setTempAnnotation(null);
  };

  const deleteSelectedAnnotation = () => {
    if (selectedAnnotationId) {
      setAnnotations(prev => prev.filter(a => a.id !== selectedAnnotationId));
      setSelectedAnnotationId(null);
      setOutputUrl(null);
      toast.success("Annotation removed");
    }
  };

  const handleSave = async () => {
    if (!file) {
      toast.error("No file loaded.");
      return;
    }

    try {
      setIsProcessing(true);
      const { PDFDocument, rgb } = await import("pdf-lib");
      
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();

      for (const ann of annotations) {
        const pageIdx = ann.page - 1;
        if (pageIdx < 0 || pageIdx >= pages.length) continue;

        const targetPage = pages[pageIdx];
        const { width, height } = targetPage.getSize();

        const annWidth = (ann.width / 100) * width;
        const annHeight = (ann.height / 100) * height;
        const x = (ann.x / 100) * width;
        const y = height - ((ann.y + ann.height) / 100) * height;

        const r = parseInt(ann.color.slice(1, 3), 16) / 255;
        const g = parseInt(ann.color.slice(3, 5), 16) / 255;
        const b = parseInt(ann.color.slice(5, 7), 16) / 255;

        if (ann.type === "highlight") {
          targetPage.drawRectangle({
            x,
            y,
            width: annWidth,
            height: annHeight,
            color: rgb(r, g, b),
            opacity: 0.4,
          });
        } else if (ann.type === "underline") {
          targetPage.drawRectangle({
            x,
            y,
            width: annWidth,
            height: 2,
            color: rgb(r, g, b),
          });
        } else if (ann.type === "strikeout") {
          targetPage.drawRectangle({
            x,
            y: y + (annHeight / 2) - 1,
            width: annWidth,
            height: 2,
            color: rgb(r, g, b),
          });
        }
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as any], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      
      setOutputUrl(url);
      toast.success("Annotations saved successfully!");
      recordHistory("Annotate PDF");
    } catch (error) {
      console.error("Error saving annotations:", error);
      toast.error("Failed to save annotations.");
    } finally {
      setIsProcessing(false);
    }
  };

  const currentPageAnnotations = annotations.filter((a) => a.page === currentPage);

  // Load pdfjs document
  useEffect(() => {
    if (!file) {
      // eslint-disable-next-line
      reset();
      return;
    }

    const loadPdf = async () => {
      try {
        setIsProcessing(true);
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        
        const arrayBuffer = await file.arrayBuffer();
        const loadingTask = (pdfjsLib as unknown as { getDocument: (opts: { data: ArrayBuffer }) => { promise: Promise<unknown> } }).getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        setPdfDoc(pdf);
        
        if (pdf && typeof pdf === 'object' && 'numPages' in pdf) {
          setNumPages(pdf.numPages as number);
        }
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

  // Render current page to workspace canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let isMounted = true;

    const renderPage = async () => {
      try {
        if (!pdfDoc || typeof pdfDoc !== 'object' || !('getPage' in pdfDoc)) return;
        const page = await (pdfDoc as { getPage: (num: number) => Promise<unknown> }).getPage(currentPage);
        
        if (!page || typeof page !== 'object' || !('getViewport' in page)) return;
        const viewport = (page as { getViewport: (opts: { scale: number }) => { width: number; height: number } }).getViewport({ scale: (zoom / 100) * 1.2 });
        
        const canvas = canvasRef.current;
        if (!canvas || !isMounted) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;
        setCanvasDimensions({ width: viewport.width, height: viewport.height });

        const context = canvas.getContext("2d");
        if (!context) return;
        
        if ('render' in page) {
          const renderTask = (page as { render: (opts: { canvasContext: CanvasRenderingContext2D; viewport: { width: number; height: number } }) => { promise: Promise<void> } }).render({
            canvasContext: context,
            viewport: viewport,
          });
          await renderTask.promise;
        }
      } catch (err) {
        console.error("Error rendering PDF page:", err);
      }
    };

    renderPage();

    return () => {
      isMounted = false;
    };
  }, [pdfDoc, currentPage, zoom]);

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
          <div className="h-5 w-px bg-border hidden sm:block" />
          <div className="flex flex-col min-w-0">
            <span className="text-xs sm:text-sm font-semibold text-foreground truncate max-w-[120px] sm:max-w-xs font-sans">
              {file ? file.name : "RaiPDF Annotate"}
            </span>
            <span className="text-[9px] sm:text-[11px] text-muted-foreground font-mono truncate">
              {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB • Annotate Mode` : "No document loaded"}
            </span>
          </div>
        </div>

        {file && (
          <div className="flex items-center gap-2 sm:gap-3">
            <Button variant="outline" onClick={reset} className="text-xs h-8 sm:h-9 px-2 sm:px-4">
              Change File
            </Button>
            {outputUrl ? (
              <a
                href={outputUrl}
                download="annotated-document.pdf"
                className="inline-flex items-center justify-center rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground shadow hover:bg-primary/90 h-8 sm:h-9 px-2 sm:px-4 shadow-md shadow-primary/10 gap-1.5 sm:gap-2 font-sans"
              >
                <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>Download</span>
              </a>
            ) : (
              <Button
                onClick={handleSave}
                disabled={isProcessing}
                className="shadow-md shadow-primary/10 gap-1.5 sm:gap-2 text-xs h-8 sm:h-9 px-2 sm:px-4"
              >
                <Save className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>Save</span>
              </Button>
            )}
          </div>
        )}
      </header>

      {!file ? (
        <div className="flex-1 flex items-center justify-center p-8 bg-secondary/30">
          <div className="w-full max-w-2xl text-center space-y-6">
            <h2 className="text-2xl font-bold text-foreground">Upload your document to begin</h2>
            <UploadZone
              onUpload={handleUpload}
              maxFiles={1}
              title="Upload PDF to annotate"
              description="Drag and drop or click to upload."
            />
          </div>
        </div>
      ) : (
        <div className="flex-1 flex overflow-hidden relative">
          {/* Center Workspace Canvas */}
          <main className="flex-1 bg-secondary/40 flex flex-col relative overflow-hidden">
            {/* Toolbar */}
            <div className="h-auto min-h-12 border-b border-border bg-card flex flex-col sm:flex-row items-center justify-center gap-4 p-4 z-30 shrink-0">
              <div className="flex items-center gap-2 bg-secondary p-2 rounded-xl border border-border">
                <button
                  onClick={() => {
                    setActiveTool("select");
                    setSelectedAnnotationId(null);
                  }}
                  className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${
                    activeTool === "select"
                      ? "text-primary bg-card shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-card/50"
                  }`}
                  title="Select / Move"
                >
                  <MousePointerClick className="w-5 h-5" />
                </button>
                <div className="w-px h-6 bg-border mx-2" />
                <button
                  onClick={() => {
                    setActiveTool("highlight");
                    setSelectedAnnotationId(null);
                  }}
                  className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${
                    activeTool === "highlight"
                      ? "text-primary bg-card shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-card/50"
                  }`}
                  title="Highlight"
                >
                  <Highlighter className="w-5 h-5" />
                </button>
                <button
                  onClick={() => {
                    setActiveTool("underline");
                    setSelectedAnnotationId(null);
                  }}
                  className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${
                    activeTool === "underline"
                      ? "text-primary bg-card shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-card/50"
                  }`}
                  title="Underline"
                >
                  <Underline className="w-5 h-5" />
                </button>
                <button
                  onClick={() => {
                    setActiveTool("strikeout");
                    setSelectedAnnotationId(null);
                  }}
                  className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${
                    activeTool === "strikeout"
                      ? "text-primary bg-card shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-card/50"
                  }`}
                  title="Strikeout"
                >
                  <Strikethrough className="w-5 h-5" />
                </button>
              </div>

              {activeTool !== "select" && (
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">Color:</span>
                    {["#ffeb3b", "#4caf50", "#00bcd4", "#e91e63", "#2196f3"].map((color) => (
                      <button
                        key={color}
                        onClick={() => setCurrentColor(color)}
                        className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 ${
                          currentColor === color ? "border-primary scale-110" : "border-transparent"
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}

                    {/* Custom Color Picker */}
                    <div className="relative flex items-center justify-center w-8 h-8 rounded-full border-2 border-dashed border-muted-foreground/40 hover:border-primary transition-all group overflow-hidden shrink-0">
                      <input
                        type="color"
                        value={currentColor}
                        onChange={(e) => setCurrentColor(e.target.value)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <span 
                        className="w-5 h-5 rounded-full transition-transform group-hover:scale-110 pointer-events-none"
                        style={{ 
                          background: !["#ffeb3b", "#4caf50", "#00bcd4", "#e91e63", "#2196f3"].includes(currentColor) 
                            ? currentColor 
                            : "linear-gradient(45deg, #ff0000, #00ff00, #0000ff)" 
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedAnnotationId && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={deleteSelectedAnnotation}
                  className="text-xs"
                >
                  Delete Annotation
                </Button>
              )}

              <div className="flex items-center gap-2 bg-secondary p-2 rounded-xl border border-border">
                <button
                  onClick={() => setZoom((z) => Math.max(z - 10, 50))}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono px-2 text-foreground font-semibold">{zoom}%</span>
                <button
                  onClick={() => setZoom((z) => Math.min(z + 10, 200))}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Document Canvas Wrapper */}
            <div className="flex-1 overflow-auto p-4 sm:p-8 flex items-start justify-center">
              <div
                ref={canvasContainerRef}
                className={`relative bg-white dark:bg-zinc-950 rounded-xl border border-border shadow-lg overflow-hidden select-none ${
                  activeTool !== "select" ? "touch-none" : ""
                }`}
                style={{
                  width: canvasDimensions.width ? `${canvasDimensions.width}px` : "auto",
                  height: canvasDimensions.height ? `${canvasDimensions.height}px` : "auto",
                }}
                onMouseDown={handleStart}
                onMouseMove={handleMove}
                onMouseUp={handleEnd}
                onMouseLeave={handleEnd}
                onTouchStart={handleStart}
                onTouchMove={handleMove}
                onTouchEnd={handleEnd}
              >
                <canvas ref={canvasRef} className="block" />

                {/* Annotations */}
                {currentPageAnnotations.map((annotation) => (
                  <div
                    key={annotation.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (activeTool === "select") {
                        setSelectedAnnotationId(annotation.id);
                      }
                    }}
                    className={`absolute transition-all ${
                      selectedAnnotationId === annotation.id ? "ring-2 ring-primary" : ""
                    }`}
                    style={{
                      left: `${annotation.x}%`,
                      top: `${annotation.y}%`,
                      width: `${annotation.width}%`,
                      height: `${annotation.height}%`,
                    }}
                  >
                    {annotation.type === "highlight" && (
                      <div
                        className="w-full h-full"
                        style={{
                          backgroundColor: annotation.color,
                          opacity: 0.4,
                        }}
                      />
                    )}
                    {annotation.type === "underline" && (
                      <div
                        className="absolute bottom-0 left-0 w-full"
                        style={{
                          borderBottom: `3px solid ${annotation.color}`,
                        }}
                      />
                    )}
                    {annotation.type === "strikeout" && (
                      <div
                        className="absolute top-1/2 left-0 w-full"
                        style={{
                          borderBottom: `3px solid ${annotation.color}`,
                          transform: "translateY(-50%)",
                        }}
                      />
                    )}
                  </div>
                ))}

                {/* Temporary Annotation while drawing */}
                {tempAnnotation && typeof tempAnnotation.width === 'number' && typeof tempAnnotation.height === 'number' && typeof tempAnnotation.x === 'number' && typeof tempAnnotation.y === 'number' && typeof tempAnnotation.type === 'string' && typeof tempAnnotation.color === 'string' && tempAnnotation.width > 1 && tempAnnotation.height > 1 && (
                  <div
                    className="absolute pointer-events-none"
                    style={{
                      left: `${tempAnnotation.x}%`,
                      top: `${tempAnnotation.y}%`,
                      width: `${tempAnnotation.width}%`,
                      height: `${tempAnnotation.height}%`,
                    }}
                  >
                    {tempAnnotation.type === "highlight" && (
                      <div
                        className="w-full h-full"
                        style={{
                          backgroundColor: tempAnnotation.color,
                          opacity: 0.3,
                        }}
                      />
                    )}
                    {tempAnnotation.type === "underline" && (
                      <div
                        className="absolute bottom-0 left-0 w-full"
                        style={{
                          borderBottom: `3px solid ${tempAnnotation.color}`,
                          opacity: 0.5,
                        }}
                      />
                    )}
                    {tempAnnotation.type === "strikeout" && (
                      <div
                        className="absolute top-1/2 left-0 w-full"
                        style={{
                          borderBottom: `3px solid ${tempAnnotation.color}`,
                          opacity: 0.5,
                          transform: "translateY(-50%)",
                        }}
                      />
                    )}
                  </div>
                )}

                {!pdfDoc && isProcessing && (
                  <div className="w-[720px] h-[960px] flex flex-col items-center justify-center bg-card text-muted-foreground gap-3">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    <span>Rendering PDF pages...</span>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Floating Canvas Navigation Controls */}
            {!!pdfDoc && (
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-card/95 backdrop-blur border border-border px-6 py-3 rounded-full shadow-lg flex items-center gap-6 z-40 text-sm">
                <button
                  onClick={() => {
                    setCurrentPage((p) => Math.max(1, p - 1));
                    setSelectedAnnotationId(null);
                  }}
                  className="text-muted-foreground hover:text-foreground disabled:opacity-50"
                  disabled={currentPage <= 1}
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <span className="font-mono font-bold text-foreground">
                  Page {currentPage} of {numPages}
                </span>
                <button
                  onClick={() => {
                    setCurrentPage((p) => Math.min(numPages, p + 1));
                    setSelectedAnnotationId(null);
                  }}
                  className="text-muted-foreground hover:text-foreground disabled:opacity-50"
                  disabled={currentPage >= numPages}
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
}
