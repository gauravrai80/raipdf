"use client";

import { useState, useEffect, useRef } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { 
  Type, FileDown, ArrowLeft, Image as ImageIcon, 
  MousePointerClick, Highlighter, PenLine, Shapes, 
  ZoomIn, ZoomOut, Sparkles, Sliders, FileText,
  Save, Download, Trash2, ChevronLeft, ChevronRight, Loader2
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { recordHistory } from "@/lib/utils";

interface Annotation {
  id: string;
  type: "text" | "image" | "shape" | "drawing";
  page: number; // 1-indexed
  x: number; // percentage (0 to 100) from left
  y: number; // percentage (0 to 100) from top
  width?: number; // percentage width
  height?: number; // percentage height
  text?: string;
  fontSize?: number;
  color?: string; // hex
  imageFile?: File;
  imagePreview?: string;
  shapeType?: "rectangle" | "circle";
  fillColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
  paths?: Array<{
    points: Array<{ x: number; y: number }>;
    color: string;
    width: number;
    opacity: number;
  }>;
}

export default function EditPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  
  // PDF states
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(100);
  const [canvasDimensions, setCanvasDimensions] = useState({ width: 0, height: 0 });
  
  // Editor tool states
  const [activeTool, setActiveTool] = useState<'select' | 'text' | 'image' | 'pen' | 'highlighter' | 'shape'>('text');
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  
  // Properties panel states (bind to selected or defaults)
  const [text, setText] = useState("");
  const [fontSize, setFontSize] = useState("24");
  const [fontColor, setFontColor] = useState("#FF0000");
  const [strokeColor, setStrokeColor] = useState("#FF0000");
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [shapeType, setShapeType] = useState<'rectangle' | 'circle'>('rectangle');
  
  // Drawing states
  const [currentDrawingPath, setCurrentDrawingPath] = useState<{
    points: Array<{ x: number; y: number }>;
    color: string;
    width: number;
    opacity: number;
  } | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>("");

  // Responsive sidebar states
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(false);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  // Set default zoom lower on mobile screens
  useEffect(() => {
    if (typeof window !== "undefined") {
      if (window.innerWidth < 768) {
        setZoom(50);
      }
    }
  }, []);

  // Load pdfjs document
  useEffect(() => {
    if (!file) {
      setPdfDoc(null);
      setNumPages(0);
      setCurrentPage(1);
      setAnnotations([]);
      setSelectedAnnotationId(null);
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

  // Render current page to workspace canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let isMounted = true;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(currentPage);
        // Calculate viewport at a reasonable scale, adjusting for zoom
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
        console.error("Error rendering PDF page:", err);
      }
    };

    renderPage();

    return () => {
      isMounted = false;
    };
  }, [pdfDoc, currentPage, zoom]);

  // Clear output url when annotations change, so user has to save again
  useEffect(() => {
    setOutputUrl(null);
  }, [annotations]);

  const handleUpload = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
      setOutputUrl(null);
    }
  };

  const reset = () => {
    setFile(null);
    setText("");
    setAnnotations([]);
    setSelectedAnnotationId(null);
    setOutputUrl(null);
  };

  // Canvas interaction handlers for drawing (pen / highlighter) and placing annotations
  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;

    if (activeTool !== 'pen' && activeTool !== 'highlighter') {
      // Click to place Text / Shape
      if (activeTool === 'text') {
        const newAnn: Annotation = {
          id: Math.random().toString(36).substr(2, 9),
          type: 'text',
          page: currentPage,
          x,
          y,
          text: text || "Text Annotation",
          fontSize: parseInt(fontSize) || 24,
          color: fontColor,
        };
        setAnnotations(prev => [...prev, newAnn]);
        setSelectedAnnotationId(newAnn.id);
      } else if (activeTool === 'shape') {
        const newAnn: Annotation = {
          id: Math.random().toString(36).substr(2, 9),
          type: 'shape',
          shapeType: shapeType,
          page: currentPage,
          x,
          y,
          width: 15,
          height: 15,
          strokeColor: strokeColor,
          strokeWidth: strokeWidth,
          fillColor: 'transparent',
        };
        setAnnotations(prev => [...prev, newAnn]);
        setSelectedAnnotationId(newAnn.id);
      }
      return;
    }

    // Start drawing
    setCurrentDrawingPath({
      points: [{ x, y }],
      color: activeTool === 'highlighter' ? '#ffeb3b' : strokeColor,
      width: activeTool === 'highlighter' ? 16 : strokeWidth, // actual pixels/points
      opacity: activeTool === 'highlighter' ? 0.45 : 1.0,
    });
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (!currentDrawingPath || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;

    setCurrentDrawingPath(prev => {
      if (!prev) return null;
      return {
        ...prev,
        points: [...prev.points, { x, y }],
      };
    });
  };

  const handleCanvasMouseUp = () => {
    if (!currentDrawingPath) return;

    // Find if a drawing annotation already exists on the current page to combine paths
    const existingIndex = annotations.findIndex(
      a => a.type === 'drawing' && a.page === currentPage
    );

    if (existingIndex >= 0) {
      setAnnotations(prev => {
        const copy = [...prev];
        const ann = copy[existingIndex];
        copy[existingIndex] = {
          ...ann,
          paths: [...(ann.paths || []), currentDrawingPath],
        };
        return copy;
      });
    } else {
      const newAnn: Annotation = {
        id: Math.random().toString(36).substr(2, 9),
        type: 'drawing',
        page: currentPage,
        x: 0,
        y: 0,
        paths: [currentDrawingPath],
      };
      setAnnotations(prev => [...prev, newAnn]);
    }

    setCurrentDrawingPath(null);
  };

  // Handle annotation drag movements
  const handleAnnotationMouseDown = (e: React.MouseEvent | React.TouchEvent, ann: Annotation) => {
    e.stopPropagation();
    setSelectedAnnotationId(ann.id);

    // Sync selected annotation states to properties inputs
    if (ann.type === 'text') {
      setText(ann.text || '');
      setFontSize((ann.fontSize || 24).toString());
      setFontColor(ann.color || '#FF0000');
    } else if (ann.type === 'shape') {
      setShapeType(ann.shapeType || 'rectangle');
      setStrokeColor(ann.strokeColor || '#FF0000');
      setStrokeWidth(ann.strokeWidth || 4);
    }

    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();

    // Store drag offset relative to the annotation top-left coordinate (or center)
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const clickX = ((clientX - rect.left) / rect.width) * 100;
    const clickY = ((clientY - rect.top) / rect.height) * 100;
    const offsetX = clickX - ann.x;
    const offsetY = clickY - ann.y;

    const handleMouseMove = (moveEvent: MouseEvent | TouchEvent) => {
      if (!canvasRef.current) return;
      const moveRect = canvasRef.current.getBoundingClientRect();
      const mClientX = 'touches' in moveEvent ? moveEvent.touches[0].clientX : (moveEvent as MouseEvent).clientX;
      const mClientY = 'touches' in moveEvent ? moveEvent.touches[0].clientY : (moveEvent as MouseEvent).clientY;
      const mouseX = ((mClientX - moveRect.left) / moveRect.width) * 100;
      const mouseY = ((mClientY - moveRect.top) / moveRect.height) * 100;

      const newX = mouseX - offsetX;
      const newY = mouseY - offsetY;

      // Keep annotations inside canvas bounds
      const boundedX = Math.max(0, Math.min(100, newX));
      const boundedY = Math.max(0, Math.min(100, newY));

      setAnnotations(prev =>
        prev.map(a => (a.id === ann.id ? { ...a, x: boundedX, y: boundedY } : a))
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

  // Property update functions linked directly to active annotation state
  const handleTextChange = (val: string) => {
    setText(val);
    if (selectedAnnotationId) {
      setAnnotations(prev =>
        prev.map(a => a.id === selectedAnnotationId ? { ...a, text: val } : a)
      );
    }
  };

  const handleFontSizeChange = (val: string) => {
    setFontSize(val);
    if (selectedAnnotationId) {
      setAnnotations(prev =>
        prev.map(a => a.id === selectedAnnotationId ? { ...a, fontSize: parseInt(val) || 16 } : a)
      );
    }
  };

  const handleFontColorChange = (val: string) => {
    setFontColor(val);
    if (selectedAnnotationId) {
      setAnnotations(prev =>
        prev.map(a => a.id === selectedAnnotationId ? { ...a, color: val } : a)
      );
    }
  };

  const handleShapeTypeChange = (type: 'rectangle' | 'circle') => {
    setShapeType(type);
    if (selectedAnnotationId) {
      setAnnotations(prev =>
        prev.map(a => a.id === selectedAnnotationId ? { ...a, shapeType: type } : a)
      );
    }
  };

  const handleStrokeColorChange = (val: string) => {
    setStrokeColor(val);
    if (selectedAnnotationId) {
      setAnnotations(prev =>
        prev.map(a => a.id === selectedAnnotationId ? { ...a, strokeColor: val } : a)
      );
    }
  };

  const handleStrokeWidthChange = (val: number) => {
    setStrokeWidth(val);
    if (selectedAnnotationId) {
      setAnnotations(prev =>
        prev.map(a => a.id === selectedAnnotationId ? { ...a, strokeWidth: val } : a)
      );
    }
  };

  const handleFillColorChange = (val: string) => {
    if (selectedAnnotationId) {
      setAnnotations(prev =>
        prev.map(a => a.id === selectedAnnotationId ? { ...a, fillColor: val } : a)
      );
    }
  };

  const handleImageWidthChange = (val: number) => {
    if (selectedAnnotationId) {
      setAnnotations(prev =>
        prev.map(a => a.id === selectedAnnotationId ? { ...a, width: val } : a)
      );
    }
  };

  const handleImageHeightChange = (val: number) => {
    if (selectedAnnotationId) {
      setAnnotations(prev =>
        prev.map(a => a.id === selectedAnnotationId ? { ...a, height: val } : a)
      );
    }
  };

  const deleteSelectedAnnotation = () => {
    if (selectedAnnotationId) {
      setAnnotations(prev => prev.filter(a => a.id !== selectedAnnotationId));
      setSelectedAnnotationId(null);
      toast.success("Annotation removed");
    }
  };

  // Save changes by editing PDF structure with pdf-lib
  const handleEdit = async () => {
    if (!file) {
      toast.error("Please provide a file to save.");
      return;
    }

    try {
      setIsProcessing(true);
      const { PDFDocument, rgb, StandardFonts } = await import("pdf-lib");
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
      
      const pages = pdfDoc.getPages();

      // Loop through all annotations and render onto appropriate pages
      for (const ann of annotations) {
        const pageIdx = ann.page - 1;
        if (pageIdx < 0 || pageIdx >= pages.length) continue;

        const targetPage = pages[pageIdx];
        const { width, height } = targetPage.getSize();

        if (ann.type === 'text' && ann.text) {
          const x = (ann.x / 100) * width;
          // Offset y by fontSize so that the top-left matches CSS alignment
          const y = height - ((ann.y / 100) * height) - (ann.fontSize || 24);

          const color = ann.color || "#FF0000";
          const r = parseInt(color.slice(1, 3), 16) / 255;
          const g = parseInt(color.slice(3, 5), 16) / 255;
          const b = parseInt(color.slice(5, 7), 16) / 255;

          targetPage.drawText(ann.text, {
            x,
            y,
            size: ann.fontSize || 24,
            font: helveticaFont,
            color: rgb(r, g, b),
          });
        }
        else if (ann.type === 'image' && ann.imageFile) {
          const imgBuffer = await ann.imageFile.arrayBuffer();
          let pdfImage;
          if (ann.imageFile.type === "image/png") {
            pdfImage = await pdfDoc.embedPng(imgBuffer);
          } else {
            pdfImage = await pdfDoc.embedJpg(imgBuffer);
          }

          const annWidth = ((ann.width || 30) / 100) * width;
          const annHeight = ((ann.height || 20) / 100) * height;
          const x = (ann.x / 100) * width - annWidth / 2;
          const y = height - ((ann.y / 100) * height) - annHeight / 2;

          targetPage.drawImage(pdfImage, {
            x,
            y,
            width: annWidth,
            height: annHeight,
          });
        }
        else if (ann.type === 'shape') {
          const annWidth = ((ann.width || 15) / 100) * width;
          const annHeight = ((ann.height || 15) / 100) * height;
          const x = (ann.x / 100) * width - annWidth / 2;
          const y = height - ((ann.y / 100) * height) - annHeight / 2;

          const strokeCol = ann.strokeColor || "#FF0000";
          const sr = parseInt(strokeCol.slice(1, 3), 16) / 255;
          const sg = parseInt(strokeCol.slice(3, 5), 16) / 255;
          const sb = parseInt(strokeCol.slice(5, 7), 16) / 255;

          let fillColorObj = undefined;
          if (ann.fillColor && ann.fillColor !== 'transparent') {
            const fr = parseInt(ann.fillColor.slice(1, 3), 16) / 255;
            const fg = parseInt(ann.fillColor.slice(3, 5), 16) / 255;
            const fb = parseInt(ann.fillColor.slice(5, 7), 16) / 255;
            fillColorObj = rgb(fr, fg, fb);
          }

          if (ann.shapeType === 'circle') {
            const radius = Math.min(annWidth, annHeight) / 2;
            targetPage.drawCircle({
              x: x + annWidth / 2,
              y: y + annHeight / 2,
              size: radius,
              borderColor: rgb(sr, sg, sb),
              borderWidth: ann.strokeWidth || 4,
              color: fillColorObj,
            });
          } else {
            targetPage.drawRectangle({
              x,
              y,
              width: annWidth,
              height: annHeight,
              borderColor: rgb(sr, sg, sb),
              borderWidth: ann.strokeWidth || 4,
              color: fillColorObj,
            });
          }
        }
        else if (ann.type === 'drawing') {
          for (const path of ann.paths || []) {
            for (let i = 0; i < path.points.length - 1; i++) {
              const p1 = path.points[i];
              const p2 = path.points[i + 1];

              const x1 = (p1.x / 100) * width;
              const y1 = height - ((p1.y / 100) * height);
              const x2 = (p2.x / 100) * width;
              const y2 = height - ((p2.y / 100) * height);

              const r = parseInt(path.color.slice(1, 3), 16) / 255;
              const g = parseInt(path.color.slice(3, 5), 16) / 255;
              const b = parseInt(path.color.slice(5, 7), 16) / 255;

              targetPage.drawLine({
                start: { x: x1, y: y1 },
                end: { x: x2, y: y2 },
                thickness: path.width,
                color: rgb(r, g, b),
                opacity: path.opacity,
              });
            }
          }
        }
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as unknown as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      
      setOutputUrl(url);
      setOutputFileName(file.name.replace(".pdf", "_edited.pdf"));
      toast.success("Changes saved successfully!");
      recordHistory("Edit PDF");
    } catch (error) {
      console.error(error);
      toast.error("Failed to edit PDF.");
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
          {file && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setIsLeftSidebarOpen(!isLeftSidebarOpen);
                setIsRightSidebarOpen(false);
              }}
              className="md:hidden h-9 w-9 text-muted-foreground hover:text-foreground"
              title="Toggle Pages"
            >
              <FileText className="w-5 h-5" />
            </Button>
          )}
          <div className="h-5 w-px bg-border hidden sm:block"></div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs sm:text-sm font-semibold text-foreground truncate max-w-[120px] sm:max-w-xs font-sans">
              {file ? file.name : "RaiPDF Editor"}
            </span>
            <span className="text-[9px] sm:text-[11px] text-muted-foreground font-mono truncate">
              {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB • Edit Mode` : "No document loaded"}
            </span>
          </div>
        </div>

        {file && (
          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setIsRightSidebarOpen(!isRightSidebarOpen);
                setIsLeftSidebarOpen(false);
              }}
              className="md:hidden h-9 w-9 text-muted-foreground hover:text-foreground"
              title="Toggle Properties"
            >
              <Sliders className="w-5 h-5" />
            </Button>
            <Button 
              variant="outline" 
              onClick={reset}
              className="text-xs h-8 sm:h-9 px-2 sm:px-4"
            >
              <span className="hidden sm:inline">Change File</span>
              <span className="sm:hidden">Change</span>
            </Button>
            {outputUrl ? (
              <a 
                href={outputUrl} 
                download={outputFileName}
                className="inline-flex items-center justify-center rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground shadow hover:bg-primary/90 h-8 sm:h-9 px-2 sm:px-4 shadow-md shadow-primary/10 gap-1.5 sm:gap-2 font-sans"
              >
                <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>Export<span className="hidden sm:inline"> PDF</span></span>
              </a>
            ) : (
              <Button 
                onClick={handleEdit} 
                disabled={isProcessing}
                className="shadow-md shadow-primary/10 gap-1.5 sm:gap-2 text-xs h-8 sm:h-9 px-2 sm:px-4"
              >
                <Save className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>Save<span className="hidden sm:inline"> Changes</span></span>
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
              title="Upload PDF to edit"
              description="Drag and drop or click to upload."
            />
          </div>
        </div>
      ) : (
        <div className="flex-1 flex overflow-hidden relative">
          
          {/* Mobile Sidebar Backdrop */}
          {(isLeftSidebarOpen || isRightSidebarOpen) && (
            <div 
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 md:hidden animate-fade-in"
              onClick={() => {
                setIsLeftSidebarOpen(false);
                setIsRightSidebarOpen(false);
              }}
            />
          )}

          {/* Left Sidebar - Page Previews */}
          <aside className={`fixed md:static inset-y-0 left-0 w-52 bg-card border-r border-border flex flex-col shrink-0 z-40 transition-transform duration-200 ${
            isLeftSidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
          }`}>
            <div className="p-4 border-b border-border bg-secondary/30 flex justify-between items-center">
              <span className="text-xs font-semibold text-foreground uppercase tracking-wider font-mono font-bold">Pages</span>
              <FileText className="w-4 h-4 text-muted-foreground" />
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-card">
              {pdfDoc && Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => (
                <div 
                  key={pageNum}
                  onClick={() => {
                    setCurrentPage(pageNum);
                    setSelectedAnnotationId(null);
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
            {/* Toolbar */}
            <div className="h-auto min-h-12 border-b border-border bg-card flex flex-col sm:flex-row items-center justify-center gap-2 p-2 z-30 shrink-0">
              <div className="flex flex-wrap items-center justify-center gap-1 bg-secondary p-1 rounded-lg border border-border">
                <button 
                  onClick={() => { setActiveTool('select'); setSelectedAnnotationId(null); }}
                  className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
                    activeTool === 'select' ? "text-primary bg-card shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-card/50"
                  }`}
                  title="Select / Move"
                >
                  <MousePointerClick className="w-4 h-4" />
                </button>
                <div className="w-px h-4 bg-border hidden sm:block"></div>
                <button 
                  onClick={() => { setActiveTool('text'); setSelectedAnnotationId(null); }}
                  className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
                    activeTool === 'text' ? "text-primary bg-card shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-card/50"
                  }`}
                  title="Text Annotation"
                >
                  <Type className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => { setActiveTool('image'); setSelectedAnnotationId(null); }}
                  className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
                    activeTool === 'image' ? "text-primary bg-card shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-card/50"
                  }`}
                  title="Insert Image"
                >
                  <ImageIcon className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => { setActiveTool('pen'); setSelectedAnnotationId(null); }}
                  className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
                    activeTool === 'pen' ? "text-primary bg-card shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-card/50"
                  }`}
                  title="Pen Drawing"
                >
                  <PenLine className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => { setActiveTool('highlighter'); setSelectedAnnotationId(null); }}
                  className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
                    activeTool === 'highlighter' ? "text-primary bg-card shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-card/50"
                  }`}
                  title="Highlight"
                >
                  <Highlighter className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => { setActiveTool('shape'); setSelectedAnnotationId(null); }}
                  className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
                    activeTool === 'shape' ? "text-primary bg-card shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-card/50"
                  }`}
                  title="Shapes"
                >
                  <Shapes className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1 bg-secondary p-1 rounded-lg border border-border">
                <button 
                  onClick={() => setZoom(z => Math.max(z - 10, 50))}
                  className="w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-mono px-2 text-foreground font-semibold">{zoom}%</span>
                <button 
                  onClick={() => setZoom(z => Math.min(z + 10, 200))}
                  className="w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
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
                onMouseDown={handleCanvasMouseDown}
                onMouseMove={handleCanvasMouseMove}
                onMouseUp={handleCanvasMouseUp}
                onTouchStart={handleCanvasMouseDown}
                onTouchMove={handleCanvasMouseMove}
                onTouchEnd={handleCanvasMouseUp}
              >
                <canvas ref={canvasRef} className="block" />
                
                {/* SVG Drawing/Highlighting Layer */}
                <svg 
                  className="absolute inset-0 w-full h-full pointer-events-none z-20"
                  viewBox="0 0 100 100" 
                  preserveAspectRatio="none"
                >
                  {/* Completed drawing paths */}
                  {annotations
                    .filter(a => a.type === 'drawing' && a.page === currentPage)
                    .map(a => 
                      a.paths?.map((path, idx) => {
                        if (path.points.length < 2) return null;
                        const d = path.points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                        return (
                          <path
                            key={`${a.id}-${idx}`}
                            d={d}
                            stroke={path.color}
                            strokeWidth={path.width}
                            strokeOpacity={path.opacity}
                            fill="none"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            vectorEffect="non-scaling-stroke"
                          />
                        );
                      })
                    )}
                  
                  {/* Real-time drawing path */}
                  {currentDrawingPath && currentDrawingPath.points.length >= 2 && (
                    <path
                      d={currentDrawingPath.points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')}
                      stroke={currentDrawingPath.color}
                      strokeWidth={currentDrawingPath.width}
                      strokeOpacity={currentDrawingPath.opacity}
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  )}
                </svg>

                {/* Render Text, Image, Shape Annotations */}
                {annotations
                  .filter(a => a.page === currentPage)
                  .map(a => {
                    const isSelected = selectedAnnotationId === a.id;
                    if (a.type === 'text') {
                      return (
                        <div
                          key={a.id}
                          className={`absolute p-1 cursor-move select-none whitespace-nowrap leading-none ${
                            isSelected ? "border border-primary ring-2 ring-primary/20 bg-primary/5 rounded" : "border border-transparent hover:border-dashed hover:border-primary/50"
                          }`}
                          style={{
                            left: `${a.x}%`,
                            top: `${a.y}%`,
                            fontSize: `${a.fontSize}px`,
                            color: a.color,
                            fontFamily: "sans-serif",
                          }}
                          onMouseDown={(e) => handleAnnotationMouseDown(e, a)}
                          onTouchStart={(e) => handleAnnotationMouseDown(e, a)}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedAnnotationId(a.id);
                          }}
                        >
                          {a.text || "Empty Text"}
                        </div>
                      );
                    }
                    if (a.type === 'image' && a.imagePreview) {
                      return (
                        <div
                          key={a.id}
                          className={`absolute cursor-move select-none p-0.5 ${
                            isSelected ? "border-2 border-primary bg-primary/5" : "border border-dashed border-muted-foreground/30 hover:border-primary"
                          }`}
                          style={{
                            left: `${a.x}%`,
                            top: `${a.y}%`,
                            width: `${a.width}%`,
                            height: `${a.height}%`,
                            transform: "translate(-50%, -50%)",
                          }}
                          onMouseDown={(e) => handleAnnotationMouseDown(e, a)}
                          onTouchStart={(e) => handleAnnotationMouseDown(e, a)}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedAnnotationId(a.id);
                          }}
                        >
                          <img 
                            src={a.imagePreview} 
                            alt="annotation" 
                            className="w-full h-full object-fill pointer-events-none"
                          />
                        </div>
                      );
                    }
                    if (a.type === 'shape') {
                      return (
                        <div
                          key={a.id}
                          className={`absolute cursor-move select-none p-0.5 ${
                            isSelected ? "border-2 border-primary" : "border border-transparent hover:border-dashed hover:border-primary/50"
                          }`}
                          style={{
                            left: `${a.x}%`,
                            top: `${a.y}%`,
                            width: `${a.width}%`,
                            height: `${a.height}%`,
                            transform: "translate(-50%, -50%)",
                          }}
                          onMouseDown={(e) => handleAnnotationMouseDown(e, a)}
                          onTouchStart={(e) => handleAnnotationMouseDown(e, a)}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedAnnotationId(a.id);
                          }}
                        >
                          <div 
                            className="w-full h-full"
                            style={{
                              border: `${a.strokeWidth || 4}px solid ${a.strokeColor || "#FF0000"}`,
                              backgroundColor: a.fillColor || "transparent",
                              borderRadius: a.shapeType === 'circle' ? '50%' : '0%',
                            }}
                          />
                        </div>
                      );
                    }
                    return null;
                  })}

                {!pdfDoc && isProcessing && (
                  <div className="w-[720px] h-[960px] flex flex-col items-center justify-center bg-card text-muted-foreground gap-3">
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
                    setSelectedAnnotationId(null);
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
                    setSelectedAnnotationId(null);
                  }}
                  className="text-muted-foreground hover:text-foreground disabled:opacity-50"
                  disabled={currentPage >= numPages}
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </main>

          {/* Right Sidebar Properties Panel */}
          <aside className={`fixed md:static inset-y-0 right-0 w-[300px] bg-card border-l border-border flex flex-col shrink-0 z-40 transition-transform duration-200 ${
            isRightSidebarOpen ? "translate-x-0" : "translate-x-full md:translate-x-0"
          }`}>
            <div className="p-4 border-b border-border bg-secondary/30 flex justify-between items-center">
              <span className="text-xs font-semibold text-foreground flex items-center gap-2 uppercase tracking-wider font-mono">
                <Sliders className="w-4 h-4 text-primary" />
                Properties Panel
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Active Tool Label */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider font-mono">
                  Active Tool
                </span>
                <div className="text-sm font-semibold capitalize text-primary flex items-center gap-1.5">
                  {activeTool === 'select' ? 'Select / Move' : activeTool} Tool
                </div>
              </div>

              <div className="h-px bg-border w-full"></div>

              {/* Show context properties if an annotation is selected */}
              {selectedAnnotationId ? (
                (() => {
                  const ann = annotations.find(a => a.id === selectedAnnotationId);
                  if (!ann) return null;
                  return (
                    <div className="space-y-6">
                      <div className="flex justify-between items-center bg-secondary/40 p-2.5 rounded-lg border border-border">
                        <span className="text-xs font-semibold font-mono text-muted-foreground uppercase tracking-wider">
                          Edit {ann.type}
                        </span>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={deleteSelectedAnnotation}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>

                      {ann.type === 'text' && (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-xs font-semibold text-foreground font-sans">Text Annotation Content</label>
                            <textarea 
                              placeholder="Enter text annotation here..."
                              value={ann.text || ''}
                              onChange={(e) => handleTextChange(e.target.value)}
                              rows={3}
                              className="w-full bg-secondary border border-input rounded-lg p-3 text-sm focus:border-primary outline-none focus:ring-2 focus:ring-primary/25 transition-all text-foreground resize-none"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                              <label className="text-[11px] text-muted-foreground font-sans">Font Size (px)</label>
                              <input 
                                type="number"
                                min="12" max="72"
                                value={ann.fontSize || 24}
                                onChange={(e) => handleFontSizeChange(e.target.value)}
                                className="w-full bg-secondary border border-input rounded-lg px-3 py-2 text-sm focus:border-primary outline-none text-foreground font-mono"
                              />
                            </div>
                            <div className="space-y-1.5 flex flex-col justify-end">
                              <label className="text-[11px] text-muted-foreground font-sans mb-1">Color</label>
                              <div className="flex items-center gap-2 border border-input bg-secondary rounded-lg px-2 py-1 h-9">
                                <input 
                                  type="color"
                                  value={ann.color || '#FF0000'}
                                  onChange={(e) => handleFontColorChange(e.target.value)}
                                  className="w-6 h-6 border-0 cursor-pointer p-0 bg-transparent shrink-0"
                                />
                                <span className="text-xs font-mono truncate text-foreground">{(ann.color || '#FF0000').toUpperCase()}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {ann.type === 'image' && (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-xs font-semibold text-foreground font-sans">Image Dimensions (%)</label>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-1">
                                <span className="text-[10px] text-muted-foreground">Width</span>
                                <input 
                                  type="number"
                                  min="5" max="100"
                                  value={ann.width || 30}
                                  onChange={(e) => handleImageWidthChange(parseInt(e.target.value) || 30)}
                                  className="w-full bg-secondary border border-input rounded-lg px-3 py-2 text-sm focus:border-primary outline-none text-foreground font-mono"
                                />
                              </div>
                              <div className="space-y-1">
                                <span className="text-[10px] text-muted-foreground">Height</span>
                                <input 
                                  type="number"
                                  min="5" max="100"
                                  value={ann.height || 20}
                                  onChange={(e) => handleImageHeightChange(parseInt(e.target.value) || 20)}
                                  className="w-full bg-secondary border border-input rounded-lg px-3 py-2 text-sm focus:border-primary outline-none text-foreground font-mono"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {ann.type === 'shape' && (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-xs font-semibold text-foreground font-sans">Shape Type</label>
                            <div className="flex gap-2">
                              <Button 
                                variant={ann.shapeType === 'rectangle' ? 'default' : 'outline'}
                                size="sm"
                                className="flex-1 text-xs font-sans"
                                onClick={() => handleShapeTypeChange('rectangle')}
                              >
                                Rectangle
                              </Button>
                              <Button 
                                variant={ann.shapeType === 'circle' ? 'default' : 'outline'}
                                size="sm"
                                className="flex-1 text-xs font-sans"
                                onClick={() => handleShapeTypeChange('circle')}
                              >
                                Circle
                              </Button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <label className="text-[11px] text-muted-foreground font-sans">Border Width</label>
                              <input 
                                type="number"
                                min="1" max="20"
                                value={ann.strokeWidth || 4}
                                onChange={(e) => handleStrokeWidthChange(parseInt(e.target.value) || 4)}
                                className="w-full bg-secondary border border-input rounded-lg px-3 py-2 text-sm focus:border-primary outline-none text-foreground font-mono"
                              />
                            </div>
                            <div className="space-y-1 flex flex-col justify-end">
                              <label className="text-[11px] text-muted-foreground font-sans mb-1">Border Color</label>
                              <div className="flex items-center gap-2 border border-input bg-secondary rounded-lg px-2 py-1 h-9">
                                <input 
                                  type="color"
                                  value={ann.strokeColor || '#FF0000'}
                                  onChange={(e) => handleStrokeColorChange(e.target.value)}
                                  className="w-6 h-6 border-0 cursor-pointer p-0 bg-transparent shrink-0"
                                />
                                <span className="text-xs font-mono truncate text-foreground">{(ann.strokeColor || '#FF0000').toUpperCase()}</span>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-[11px] text-muted-foreground font-sans">Fill Color</label>
                            <div className="flex gap-2">
                              <Button 
                                variant={ann.fillColor === 'transparent' ? 'default' : 'outline'}
                                size="sm"
                                className="text-xs flex-1 font-sans"
                                onClick={() => handleFillColorChange('transparent')}
                              >
                                Transparent
                              </Button>
                              <div className="flex items-center gap-2 border border-input bg-secondary rounded-lg px-2 py-1 h-9 flex-1">
                                <input 
                                  type="color"
                                  value={ann.fillColor !== 'transparent' ? ann.fillColor : '#FFFFFF'}
                                  onChange={(e) => handleFillColorChange(e.target.value)}
                                  className="w-6 h-6 border-0 cursor-pointer p-0 bg-transparent shrink-0"
                                />
                                <span className="text-xs font-mono truncate text-foreground">
                                  {ann.fillColor !== 'transparent' ? ann.fillColor?.toUpperCase() : 'NONE'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : (
                // Show default settings for selected tool
                <div className="space-y-6">
                  {activeTool === 'text' && (
                    <div className="space-y-4">
                      <div className="bg-primary/5 border border-primary/10 p-3 rounded-lg text-xs text-muted-foreground font-sans">
                        Click anywhere on the PDF page to place a text box, or use the button below.
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-foreground font-sans">Text Content</label>
                        <textarea 
                          placeholder="Enter text annotation here..."
                          value={text}
                          onChange={(e) => setText(e.target.value)}
                          rows={3}
                          className="w-full bg-secondary border border-input rounded-lg p-3 text-sm focus:border-primary outline-none focus:ring-2 focus:ring-primary/25 transition-all text-foreground resize-none"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[11px] text-muted-foreground font-sans">Font Size (px)</label>
                          <input 
                            type="number"
                            min="12" max="72"
                            value={fontSize}
                            onChange={(e) => setFontSize(e.target.value)}
                            className="w-full bg-secondary border border-input rounded-lg px-3 py-2 text-sm focus:border-primary outline-none text-foreground font-mono"
                          />
                        </div>
                        <div className="space-y-1.5 flex flex-col justify-end">
                          <label className="text-[11px] text-muted-foreground font-sans mb-1">Color</label>
                          <div className="flex items-center gap-2 border border-input bg-secondary rounded-lg px-2 py-1 h-9">
                            <input 
                              type="color"
                              value={fontColor}
                              onChange={(e) => setFontColor(e.target.value)}
                              className="w-6 h-6 border-0 cursor-pointer p-0 bg-transparent shrink-0"
                            />
                            <span className="text-xs font-mono truncate text-foreground">{fontColor.toUpperCase()}</span>
                          </div>
                        </div>
                      </div>
                      <Button 
                        onClick={() => {
                          const newAnn: Annotation = {
                            id: Math.random().toString(36).substr(2, 9),
                            type: 'text',
                            page: currentPage,
                            x: 40,
                            y: 40,
                            text: text || "Text Annotation",
                            fontSize: parseInt(fontSize) || 24,
                            color: fontColor,
                          };
                          setAnnotations(prev => [...prev, newAnn]);
                          setSelectedAnnotationId(newAnn.id);
                        }}
                        className="w-full text-xs font-sans"
                      >
                        Add Text Box
                      </Button>
                    </div>
                  )}

                  {activeTool === 'image' && (
                    <div className="space-y-4">
                      <div className="bg-primary/5 border border-primary/10 p-3 rounded-lg text-xs text-muted-foreground font-sans">
                        Upload an image to place it on the current PDF page.
                      </div>
                      <label 
                        htmlFor="image-file-upload-sidebar" 
                        className="w-full h-32 border-2 border-dashed border-border hover:border-primary rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer bg-secondary/20 hover:bg-secondary/40 transition-all"
                      >
                        <ImageIcon className="w-8 h-8 text-muted-foreground" />
                        <span className="text-xs font-medium text-muted-foreground font-sans">Click to upload image</span>
                        <input 
                          id="image-file-upload-sidebar"
                          type="file" 
                          accept="image/*"
                          onChange={(e) => {
                            const fileList = e.target.files;
                            if (fileList && fileList.length > 0) {
                              const imgFile = fileList[0];
                              const newAnn: Annotation = {
                                id: Math.random().toString(36).substr(2, 9),
                                type: 'image',
                                page: currentPage,
                                x: 50,
                                y: 50,
                                width: 30,
                                height: 20,
                                imageFile: imgFile,
                                imagePreview: URL.createObjectURL(imgFile),
                              };
                              setAnnotations(prev => [...prev, newAnn]);
                              setSelectedAnnotationId(newAnn.id);
                            }
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  {activeTool === 'pen' && (
                    <div className="space-y-4">
                      <div className="bg-primary/5 border border-primary/10 p-3 rounded-lg text-xs text-muted-foreground font-sans">
                        Draw freehand on the page by clicking and dragging on the canvas.
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[11px] text-muted-foreground font-sans">Line Width</label>
                          <input 
                            type="number"
                            min="1" max="20"
                            value={strokeWidth}
                            onChange={(e) => setStrokeWidth(parseInt(e.target.value) || 4)}
                            className="w-full bg-secondary border border-input rounded-lg px-3 py-2 text-sm focus:border-primary outline-none text-foreground font-mono"
                          />
                        </div>
                        <div className="space-y-1 flex flex-col justify-end">
                          <label className="text-[11px] text-muted-foreground font-sans mb-1">Color</label>
                          <div className="flex items-center gap-2 border border-input bg-secondary rounded-lg px-2 py-1 h-9">
                            <input 
                              type="color"
                              value={strokeColor}
                              onChange={(e) => setStrokeColor(e.target.value)}
                              className="w-6 h-6 border-0 cursor-pointer p-0 bg-transparent shrink-0"
                            />
                            <span className="text-xs font-mono truncate text-foreground">{strokeColor.toUpperCase()}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTool === 'highlighter' && (
                    <div className="space-y-4">
                      <div className="bg-primary/5 border border-primary/10 p-3 rounded-lg text-xs text-muted-foreground font-sans">
                        Draw translucent highlighting shapes on the page by dragging on the canvas.
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[11px] text-muted-foreground font-sans mb-1">Highlight Color</label>
                        <div className="flex gap-2">
                          {['#ffeb3b', '#4caf50', '#00bcd4', '#e91e63'].map((color) => (
                            <button
                              key={color}
                              className={`w-8 h-8 rounded-full border-2 transition-all ${
                                strokeColor === color ? 'border-primary scale-110 shadow' : 'border-transparent hover:scale-105'
                              }`}
                              style={{ backgroundColor: color }}
                              onClick={() => setStrokeColor(color)}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTool === 'shape' && (
                    <div className="space-y-4">
                      <div className="bg-primary/5 border border-primary/10 p-3 rounded-lg text-xs text-muted-foreground font-sans">
                        Choose a shape and click on the PDF page to add it.
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-foreground font-sans">Shape Type</label>
                        <div className="flex gap-2">
                          <Button 
                            variant={shapeType === 'rectangle' ? 'default' : 'outline'}
                            size="sm"
                            className="flex-1 text-xs font-sans"
                            onClick={() => setShapeType('rectangle')}
                          >
                            Rectangle
                          </Button>
                          <Button 
                            variant={shapeType === 'circle' ? 'default' : 'outline'}
                            size="sm"
                            className="flex-1 text-xs font-sans"
                            onClick={() => setShapeType('circle')}
                          >
                            Circle
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[11px] text-muted-foreground font-sans">Border Width</label>
                          <input 
                            type="number"
                            min="1" max="20"
                            value={strokeWidth}
                            onChange={(e) => setStrokeWidth(parseInt(e.target.value) || 4)}
                            className="w-full bg-secondary border border-input rounded-lg px-3 py-2 text-sm focus:border-primary outline-none text-foreground font-mono"
                          />
                        </div>
                        <div className="space-y-1 flex flex-col justify-end">
                          <label className="text-[11px] text-muted-foreground font-sans mb-1">Color</label>
                          <div className="flex items-center gap-2 border border-input bg-secondary rounded-lg px-2 py-1 h-9">
                            <input 
                              type="color"
                              value={strokeColor}
                              onChange={(e) => setStrokeColor(e.target.value)}
                              className="w-6 h-6 border-0 cursor-pointer p-0 bg-transparent shrink-0"
                            />
                            <span className="text-xs font-mono truncate text-foreground">{strokeColor.toUpperCase()}</span>
                          </div>
                        </div>
                      </div>

                      <Button 
                        onClick={() => {
                          const newAnn: Annotation = {
                            id: Math.random().toString(36).substr(2, 9),
                            type: 'shape',
                            shapeType: shapeType,
                            page: currentPage,
                            x: 40,
                            y: 40,
                            width: 20,
                            height: 15,
                            strokeColor: strokeColor,
                            strokeWidth: strokeWidth,
                            fillColor: 'transparent',
                          };
                          setAnnotations(prev => [...prev, newAnn]);
                          setSelectedAnnotationId(newAnn.id);
                        }}
                        className="w-full text-xs font-sans"
                      >
                        Add Shape
                      </Button>
                    </div>
                  )}

                  {activeTool === 'select' && (
                    <div className="bg-primary/5 border border-primary/10 p-3 rounded-lg text-xs text-muted-foreground font-sans">
                      Click on any text, image, or shape annotation on the page to drag, resize, or delete it.
                    </div>
                  )}
                </div>
              )}

              {/* AI Assist Box (Keep as mock UI element matching the screenshot layout) */}
              <div className="h-px bg-border w-full mt-4"></div>
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 space-y-3">
                <h4 className="text-xs font-bold text-primary flex items-center gap-1 font-sans">
                  <Sparkles className="w-3.5 h-3.5 fill-current" />
                  <span>AI Assist</span>
                </h4>
                <p className="text-xs text-muted-foreground leading-relaxed font-sans">
                  Select text nodes or highlights on the PDF canvas to summarize, rewrite, or analyze sentiments.
                </p>
                <Button variant="secondary" size="sm" className="w-full text-xs font-sans" disabled>
                  Rewrite Content
                </Button>
              </div>

            </div>
          </aside>

        </div>
      )}
    </div>
  );
}

// Sidebar Page Thumbnail Component
function PageThumbnail({ pdfDoc, pageNum }: { pdfDoc: any; pageNum: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let isMounted = true;

    const renderThumbnail = async () => {
      try {
        const page = await pdfDoc.getPage(pageNum);
        // Scale page down for a small thumbnail preview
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
