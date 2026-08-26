"use client";

import { useState, useEffect } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { AppButton } from "@/components/ui/AppButton";
import { 
  Scan, FileText, FileDown, ArrowLeft, Loader2, Sparkles, 
  AlertCircle, Copy, Download, ZoomIn, ZoomOut, Check, 
  Globe, RefreshCw, ChevronLeft, ChevronRight
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { recordHistory } from "@/lib/utils";
import Tesseract from "tesseract.js";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

interface OcrWord {
  bbox: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  };
  text: string;
}

interface OcrPage {
  id: string;
  pageNum: number;
  imageUrl: string;
  width: number;
  height: number;
  ocrText: string | null;
  ocrWords: OcrWord[] | null;
  ocrProgress: number;
  isOcrRunning: boolean;
  isOcrError: boolean;
}

const LANGUAGES = [
  { code: "eng", name: "English" },
  { code: "spa", name: "Spanish (Español)" },
  { code: "fra", name: "French (Français)" },
  { code: "deu", name: "German (Deutsch)" },
  { code: "hin", name: "Hindi (हिन्दी)" },
  { code: "ara", name: "Arabic (العربية)" },
  { code: "chi_sim", name: "Chinese Simplified (简体中文)" },
  { code: "chi_tra", name: "Chinese Traditional (繁體中文)" },
  { code: "jpn", name: "Japanese (日本語)" },
  { code: "kor", name: "Korean (한국어)" },
  { code: "por", name: "Portuguese (Português)" },
  { code: "rus", name: "Russian (Русский)" },
  { code: "ita", name: "Italian (Italiano)" },
];

export default function OcrScannerPage() {
  const [file, setFile] = useState<File | null>(null);
  const [pdfPages, setPdfPages] = useState<OcrPage[]>([]);
  const [currentPageId, setCurrentPageId] = useState<string | null>(null);
  const [ocrLanguage, setOcrLanguage] = useState<string>("eng");
  
  // App states
  const [isExtractingPdf, setIsExtractingPdf] = useState(false);
  const [extractProgress, setExtractProgress] = useState("");
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [isCompilingSearchablePdf, setIsCompilingSearchablePdf] = useState(false);
  const [compileMessage, setCompileMessage] = useState("");
  
  // UI states
  const [zoom, setZoom] = useState(100);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileTab, setMobileTab] = useState<"preview" | "ocr">("preview");
  const [textTab, setTextTab] = useState<"current" | "all">("current");
  const [copiedPage, setCopiedPage] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);

  const activePage = pdfPages.find((p) => p.id === currentPageId);

  // Responsive Layout detection
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => {
      window.removeEventListener("resize", checkMobile);
    };
  }, []);

  // Cleanup blob URLs on unmount to prevent leaks
  useEffect(() => {
    return () => {
      pdfPages.forEach((page) => {
        if (page.imageUrl.startsWith("blob:")) {
          URL.revokeObjectURL(page.imageUrl);
        }
      });
    };
  }, [pdfPages]);

  // Helper: Convert DataURL to ArrayBuffer (for pdf-lib)
  const dataUrlToArrayBuffer = (dataUrl: string) => {
    const base64 = dataUrl.split(",")[1];
    const binary = window.atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  };

  // PDF Page Extraction using pdfjs-dist
  const handleUpload = async (files: File[]) => {
    if (files.length === 0) return;
    const selectedFile = files[0];
    setFile(selectedFile);
    setIsExtractingPdf(true);
    setExtractProgress("Loading PDF document...");

    try {
      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

      const arrayBuffer = await selectedFile.arrayBuffer();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const loadingTask = (pdfjsLib as any).getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      const totalPages = pdf.numPages;

      const pagesList: OcrPage[] = [];

      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        setExtractProgress(`Rendering page ${pageNum} of ${totalPages}...`);
        
        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale: 1.5 }); // Good balance of OCR details & memory
        
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Could not get canvas context");
        
        await page.render({
          canvasContext: ctx,
          viewport: viewport
        }).promise;
        
        // Compress as JPEG to keep memory lightweight
        const imageUrl = canvas.toDataURL("image/jpeg", 0.85);
        
        pagesList.push({
          id: `page-${pageNum}-${Math.random().toString(36).substring(5)}`,
          pageNum,
          imageUrl,
          width: viewport.width,
          height: viewport.height,
          ocrText: null,
          ocrWords: null,
          ocrProgress: 0,
          isOcrRunning: false,
          isOcrError: false
        });
      }

      setPdfPages(pagesList);
      if (pagesList.length > 0) {
        setCurrentPageId(pagesList[0].id);
      }
      toast.success(`Successfully loaded ${totalPages} pages!`);
    } catch (err) {
      console.error("PDF Extraction error:", err);
      toast.error("Failed to parse PDF document. Ensure it is not protected.");
      setFile(null);
    } finally {
      setIsExtractingPdf(false);
      setExtractProgress("");
    }
  };

  // Helper: Run OCR on a single page
  const runOcrHelper = async (pageId: string) => {
    const page = pdfPages.find(p => p.id === pageId);
    if (!page) return;

    setPdfPages(prev => prev.map(p => p.id === pageId ? {
      ...p,
      isOcrRunning: true,
      isOcrError: false,
      ocrProgress: 0
    } : p));

    try {
      const result = await Tesseract.recognize(page.imageUrl, ocrLanguage, {
        logger: (m) => {
          if (m.status === "recognizing") {
            setPdfPages(prev => prev.map(p => p.id === pageId ? {
              ...p,
              ocrProgress: Math.round(m.progress * 100)
            } : p));
          }
        }
      });

      const text = result.data.text;
      const words = (result.data as unknown as { words: OcrWord[] }).words;

      setPdfPages(prev => prev.map(p => p.id === pageId ? {
        ...p,
        ocrText: text,
        ocrWords: words,
        isOcrRunning: false,
        ocrProgress: 100
      } : p));
    } catch (err) {
      console.error(`OCR processing error on page ${page.pageNum}:`, err);
      setPdfPages(prev => prev.map(p => p.id === pageId ? {
        ...p,
        isOcrRunning: false,
        isOcrError: true,
        ocrProgress: 0
      } : p));
      throw err;
    }
  };

  // Trigger: OCR for the currently active page
  const handleOcrActivePage = async () => {
    if (!activePage) return;
    try {
      await runOcrHelper(activePage.id);
      toast.success(`Text extracted from page ${activePage.pageNum}!`);
    } catch {
      toast.error(`OCR failed on page ${activePage.pageNum}.`);
    }
  };

  // Trigger: OCR for all pages sequentially
  const handleOcrAllPages = async () => {
    if (pdfPages.length === 0) return;
    setIsBatchRunning(true);

    try {
      for (let i = 0; i < pdfPages.length; i++) {
        const page = pdfPages[i];
        // Skip pages that already have extracted text to optimize execution
        if (page.ocrText) continue;

        setCurrentPageId(page.id); // Shift visual focus to the processing page
        await runOcrHelper(page.id);
      }
      toast.success("Batch OCR completed successfully!");
    } catch (err) {
      console.error("Batch OCR error:", err);
      toast.error("Batch text extraction encountered an error.");
    } finally {
      setIsBatchRunning(false);
    }
  };

  // Trigger: Download Searchable PDF with invisible selectable layer
  const handleDownloadSearchablePdf = async () => {
    if (pdfPages.length === 0 || !file) return;

    setIsCompilingSearchablePdf(true);
    setCompileMessage("Initializing searchable compiler...");

    try {
      const pdfDoc = await PDFDocument.create();
      const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

      for (let i = 0; i < pdfPages.length; i++) {
        const page = pdfPages[i];
        setCompileMessage(`Page ${i + 1} of ${pdfPages.length}: Compiling PDF elements...`);

        let ocrWords = page.ocrWords;
        let ocrText = page.ocrText;

        // Perform OCR on demand if not done yet
        if (!ocrText || !ocrWords) {
          setCompileMessage(`Page ${i + 1} of ${pdfPages.length}: Running AI Text Recognition...`);
          const result = await Tesseract.recognize(page.imageUrl, ocrLanguage);
          ocrWords = (result.data as unknown as { words: OcrWord[] }).words;
          ocrText = result.data.text;

          // Save OCR results in app state so user can view/copy them
          setPdfPages(prev => prev.map(p => p.id === page.id ? {
            ...p,
            ocrText,
            ocrWords,
            ocrProgress: 100
          } : p));
        }

        const imageBytes = dataUrlToArrayBuffer(page.imageUrl);
        const embeddedImage = await pdfDoc.embedJpg(imageBytes);

        // Map dimensions (DPI/Point scale conversion, 1 px = 0.75 points)
        const pageW = page.width * 0.75;
        const pageH = page.height * 0.75;

        const pdfPage = pdfDoc.addPage([pageW, pageH]);
        pdfPage.drawImage(embeddedImage, {
          x: 0,
          y: 0,
          width: pageW,
          height: pageH,
        });

        // Overlay transparent text layer
        if (ocrWords && ocrWords.length > 0) {
          const scaleX = pageW / page.width;
          const scaleY = pageH / page.height;

          for (const w of ocrWords) {
            const { bbox, text } = w;
            const wordWidth = (bbox.x1 - bbox.x0) * scaleX;
            const wordHeight = (bbox.y1 - bbox.y0) * scaleY;

            // PDF starts Y index at bottom-left, Tesseract starts at top-left
            const wordX = bbox.x0 * scaleX;
            const wordY = pageH - (bbox.y1 * scaleY);

            // Tweak font sizing to fit the boundary box
            const fontSize = Math.max(4, wordHeight * 0.95);

            pdfPage.drawText(text, {
              x: wordX,
              y: wordY,
              size: fontSize,
              font: helveticaFont,
              color: rgb(0, 0, 0),
              opacity: 0.001, // Copyable but visually transparent
              maxWidth: wordWidth * 1.1,
            });
          }
        }
      }

      setCompileMessage("Finalizing PDF file structure...");
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
      const downloadUrl = URL.createObjectURL(blob);

      const downloadElement = document.createElement("a");
      downloadElement.href = downloadUrl;
      downloadElement.download = `${file.name.replace(/\.[^/.]+$/, "")}_searchable.pdf`;
      document.body.appendChild(downloadElement);
      downloadElement.click();
      document.body.removeChild(downloadElement);

      toast.success("Searchable PDF compiled and downloaded!");
      recordHistory("OCR Scanner PDF");
    } catch (error) {
      console.error("PDF Compilation Error:", error);
      toast.error("Failed to construct Searchable PDF.");
    } finally {
      setIsCompilingSearchablePdf(false);
      setCompileMessage("");
    }
  };

  // Actions: Extracted text management
  const handleCopyText = (text: string, isAll: boolean) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success("Text copied to clipboard!");
    if (isAll) {
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } else {
      setCopiedPage(true);
      setTimeout(() => setCopiedPage(false), 2000);
    }
  };

  const handleDownloadTextFile = (text: string, fileName: string) => {
    if (!text) return;
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const element = document.createElement("a");
    element.href = url;
    element.download = fileName;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    URL.revokeObjectURL(url);
    toast.success("TXT file downloaded!");
  };

  const handlePageTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!activePage) return;
    const val = e.target.value;
    setPdfPages(prev => prev.map(p => p.id === activePage.id ? { ...p, ocrText: val } : p));
  };

  // Concatenate text of all pages
  const getAllConcatenatedText = () => {
    return pdfPages
      .map(p => p.ocrText 
        ? `--- Page ${p.pageNum} ---\n${p.ocrText}` 
        : `--- Page ${p.pageNum} ---\n[No text extracted yet]`
      )
      .join("\n\n");
  };

  // Navigate pages
  const handlePrevPage = () => {
    if (!activePage || pdfPages.length === 0) return;
    const index = pdfPages.findIndex(p => p.id === activePage.id);
    if (index > 0) {
      setCurrentPageId(pdfPages[index - 1].id);
    }
  };

  const handleNextPage = () => {
    if (!activePage || pdfPages.length === 0) return;
    const index = pdfPages.findIndex(p => p.id === activePage.id);
    if (index < pdfPages.length - 1) {
      setCurrentPageId(pdfPages[index + 1].id);
    }
  };

  // Reset tool
  const resetWorkspace = () => {
    pdfPages.forEach((page) => {
      if (page.imageUrl.startsWith("blob:")) {
        URL.revokeObjectURL(page.imageUrl);
      }
    });
    setFile(null);
    setPdfPages([]);
    setCurrentPageId(null);
    setZoom(100);
  };

  // Render components
  return (
    <div className="max-w-7xl mx-auto space-y-6 p-4 sm:p-6 lg:p-8 animate-fade-in relative">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div className="flex items-center gap-4">
          <Link href="/tools">
            <Button variant="ghost" size="icon" className="rounded-full hover:bg-muted/50">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-3">
              <Scan className="w-7 h-7 text-primary" />
              OCR Scanner
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Extract selectable text from scanned PDF layouts using client-side AI.
            </p>
          </div>
        </div>

        {file && (
          <Button variant="outline" size="sm" onClick={resetWorkspace} className="gap-1.5 h-9">
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Change File</span>
          </Button>
        )}
      </div>

      {/* Loading PDF overlay */}
      {isExtractingPdf && (
        <div className="glass-panel rounded-3xl p-12 text-center space-y-6 flex flex-col items-center justify-center min-h-[400px]">
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
          <h2 className="text-xl font-bold">Importing scanned layouts...</h2>
          <p className="text-muted-foreground text-sm max-w-sm">
            {extractProgress}
          </p>
          <div className="w-full max-w-xs bg-secondary h-1.5 rounded-full overflow-hidden">
            <div className="bg-primary h-full rounded-full animate-pulse" style={{ width: "100%" }} />
          </div>
        </div>
      )}

      {/* PDF upload zone */}
      {!file && !isExtractingPdf && (
        <div className="py-12">
          <UploadZone
            onUpload={handleUpload}
            maxFiles={1}
            accept={{ "application/pdf": [".pdf"] }}
            title="Upload your scanned PDF"
            description="Drag & drop your scanned PDF document here"
          />
          <div className="max-w-4xl mx-auto mt-12 grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
            {/* What the tool does */}
            <div className="glass-panel border border-border p-6 rounded-2xl bg-card/40 space-y-4">
              <h2 className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                What can you do with this tool?
              </h2>
              <ul className="space-y-3 text-xs sm:text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                  <span><strong>Get Text from Images:</strong> Quickly copy text out of scanned documents, pictures, or PDFs where text cannot be selected.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                  <span><strong>Edit Extracted Text:</strong> Modify or correct the extracted characters directly in the browser editor.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                  <span><strong>Create Searchable PDFs:</strong> Re-compile your document so that the text becomes fully copyable and searchable in any PDF reader, while keeping the original layout.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                  <span><strong>100% Private & Safe:</strong> Your documents are processed completely inside your web browser. They are never sent to a server or stored online.</span>
                </li>
              </ul>
            </div>

            {/* How to use it */}
            <div className="glass-panel border border-border p-6 rounded-2xl bg-card/40 space-y-4">
              <h2 className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                <Scan className="w-5 h-5 text-primary" />
                How to use it in 3 easy steps
              </h2>
              <ol className="space-y-4 text-xs sm:text-sm text-muted-foreground">
                <li className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    1
                  </div>
                  <div>
                    <span className="font-bold text-foreground">Upload your document:</span>
                    <p className="text-xs mt-0.5">Select a scanned PDF file using the upload box above.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    2
                  </div>
                  <div>
                    <span className="font-bold text-foreground">Choose the written language:</span>
                    <p className="text-xs mt-0.5">Choose the language written in your PDF (e.g. English) from the dropdown so the AI can read it properly.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    3
                  </div>
                  <div>
                    <span className="font-bold text-foreground">Extract, copy, or download:</span>
                    <p className="text-xs mt-0.5">Click &ldquo;Scan Current&rdquo; or &ldquo;Scan All Pages&rdquo;. Copy the extracted text to clipboard, save as a text file, or download as a Searchable PDF.</p>
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* Workspace */}
      {file && !isExtractingPdf && pdfPages.length > 0 && activePage && (
        <div className="space-y-6">
          {/* File details panel */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-muted/30 rounded-2xl border border-border/60 gap-4">
            <div className="flex items-center gap-3 text-left">
              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm truncate max-w-[280px] sm:max-w-[400px]">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(file.size / 1024 / 1024).toFixed(2)} MB • {pdfPages.length} Pages
                </p>
              </div>
            </div>

            {/* Language Selector */}
            <div className="flex items-center gap-2 self-start sm:self-center">
              <Globe className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-semibold text-muted-foreground uppercase mr-1">Doc Language (OCR):</span>
              <select
                value={ocrLanguage}
                onChange={(e) => setOcrLanguage(e.target.value)}
                disabled={isBatchRunning || activePage.isOcrRunning}
                className="bg-secondary dark:bg-zinc-800 border border-border text-foreground rounded-lg text-xs font-semibold px-3 py-1.5 focus:ring-1 focus:ring-primary focus:outline-none"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.name}</option>
                ))}
              </select>
            </div>
          </div>



          {/* Mobile Tab Swapper */}
          {isMobile && (
            <div className="flex rounded-xl bg-muted p-1 border border-border">
              <button
                onClick={() => setMobileTab("preview")}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                  mobileTab === "preview" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
                }`}
              >
                Document Preview
              </button>
              <button
                onClick={() => setMobileTab("ocr")}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                  mobileTab === "ocr" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
                }`}
              >
                Text & OCR Panel
              </button>
            </div>
          )}

          {/* Main Grid Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left Column: Visual Previewer */}
            <div className={`lg:col-span-7 xl:col-span-8 space-y-4 ${isMobile && mobileTab !== "preview" ? "hidden" : "block"}`}>
              <div className="glass-panel border border-border rounded-3xl overflow-hidden bg-card/30 flex flex-col">
                {/* Toolbar */}
                <div className="border-b border-border bg-muted/20 px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handlePrevPage}
                      disabled={pdfPages.indexOf(activePage) === 0}
                      className="h-8 w-8 rounded-lg"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <span className="text-xs font-mono font-semibold">
                      Page {activePage.pageNum} of {pdfPages.length}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleNextPage}
                      disabled={pdfPages.indexOf(activePage) === pdfPages.length - 1}
                      className="h-8 w-8 rounded-lg"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Zoom Controls */}
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setZoom(z => Math.max(50, z - 25))}
                      className="h-8 w-8 rounded-lg"
                      title="Zoom Out"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </Button>
                    <span className="text-xs font-mono font-semibold w-10 text-center">
                      {zoom}%
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setZoom(z => Math.min(200, z + 25))}
                      className="h-8 w-8 rounded-lg"
                      title="Zoom In"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setZoom(100)}
                      className="h-8 px-2 text-[10px] uppercase font-bold rounded-lg border border-border"
                    >
                      Reset
                    </Button>
                  </div>
                </div>

                {/* Live Image Box */}
                <div className="p-6 flex bg-zinc-955/20 dark:bg-zinc-900/40 relative max-h-[550px] min-h-[350px] overflow-auto">
                  <div 
                    className="relative transition-all duration-150 border border-border shadow-2xl rounded-lg overflow-hidden bg-white max-w-full m-auto"
                    style={{ width: `${zoom}%` }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activePage.imageUrl}
                      alt={`Page ${activePage.pageNum}`}
                      className="w-full h-auto select-none"
                    />

                    {/* Scanning animation */}
                    {activePage.isOcrRunning && (
                      <div className="absolute inset-0 overflow-hidden pointer-events-none">
                        <div className="absolute inset-x-0 h-1.5 bg-green-500 shadow-[0_0_15px_#22c55e] animate-scanline" />
                        <div className="absolute inset-0 bg-green-500/5" />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Thumbnails strip at the bottom */}
              <div className="p-3 bg-muted/20 border border-border rounded-2xl">
                <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2 ml-1">Document Pages</p>
                <div className="flex gap-2.5 overflow-x-auto pb-2 pt-0.5 px-1 scrollbar-thin scrollbar-thumb-muted">
                  {pdfPages.map((page) => (
                    <button
                      key={page.id}
                      onClick={() => setCurrentPageId(page.id)}
                      className={`relative flex-shrink-0 w-16 h-20 rounded-xl border overflow-hidden transition-all shadow-sm active:scale-95 ${
                        page.id === currentPageId
                          ? "border-primary ring-2 ring-primary/45"
                          : "border-border hover:border-muted-foreground/60"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={page.imageUrl} alt={`Page ${page.pageNum}`} className="w-full h-full object-cover" />
                      <div className="absolute bottom-0 inset-x-0 bg-black/70 text-[9px] text-white text-center py-0.5 font-mono">
                        {page.pageNum}
                      </div>
                      
                      {/* OCR Overlay Indicators */}
                      {page.isOcrRunning && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        </div>
                      )}
                      {page.ocrText && !page.isOcrRunning && (
                        <div className="absolute top-1 right-1 bg-green-500 rounded-full p-0.5 text-white shadow-sm">
                          <Check className="w-2.5 h-2.5" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: OCR Controls & Text Panels */}
            <div className={`lg:col-span-5 xl:col-span-4 space-y-4 ${isMobile && mobileTab !== "ocr" ? "hidden" : "block"}`}>
              {/* Settings & Primary Actions */}
              <div className="glass-panel border border-border rounded-3xl p-5 bg-card/30 space-y-4">
                <h3 className="text-sm font-bold flex items-center gap-2 text-foreground">
                  <Sparkles className="w-4 h-4 text-primary" />
                  AI Text Actions
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <AppButton
                    variant="secondary"
                    onClick={handleOcrActivePage}
                    disabled={isBatchRunning || activePage.isOcrRunning}
                    className="text-xs h-10 gap-1.5 font-bold"
                  >
                    {activePage.isOcrRunning ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Reading...</span>
                      </>
                    ) : (
                      <>
                        <Scan className="w-4 h-4 text-primary" />
                        <span>Scan Current</span>
                      </>
                    )}
                  </AppButton>

                  <AppButton
                    variant="primary"
                    onClick={handleOcrAllPages}
                    disabled={isBatchRunning || activePage.isOcrRunning}
                    className="text-xs h-10 gap-1.5 font-bold"
                  >
                    {isBatchRunning ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Scanning...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Scan All Pages</span>
                      </>
                    )}
                  </AppButton>
                </div>

                <AppButton
                  variant="secondary"
                  onClick={handleDownloadSearchablePdf}
                  disabled={isCompilingSearchablePdf || isBatchRunning || activePage.isOcrRunning}
                  className="w-full text-xs h-11 gap-2 font-bold border-primary/20 hover:border-primary/50 text-primary hover:bg-primary/5"
                >
                  {isCompilingSearchablePdf ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Compiling searchable layer...</span>
                    </>
                  ) : (
                    <>
                      <FileDown className="w-4 h-4" />
                      <span>Download Searchable PDF</span>
                    </>
                  )}
                </AppButton>

                {/* Progress notifications */}
                {activePage.isOcrRunning && (
                  <div className="space-y-1.5 p-3 bg-secondary/50 rounded-xl border border-border/60">
                    <div className="flex justify-between text-[11px] font-mono text-muted-foreground">
                      <span>Reading page {activePage.pageNum}...</span>
                      <span>{activePage.ocrProgress}%</span>
                    </div>
                    <div className="w-full bg-secondary dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-primary h-full rounded-full transition-all duration-200"
                        style={{ width: `${activePage.ocrProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {isBatchRunning && (
                  <div className="space-y-2 p-3 bg-secondary/50 rounded-xl border border-border/60">
                    <p className="text-[11px] font-bold text-primary flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Batch Progress Running
                    </p>
                    <div className="w-full bg-secondary dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-primary h-full rounded-full transition-all duration-300 animate-pulse"
                        style={{
                          width: `${Math.round(
                            (pdfPages.filter((p) => p.ocrText).length / pdfPages.length) * 100
                          )}%`
                        }}
                      />
                    </div>
                    <div className="flex justify-between text-[9px] font-mono text-muted-foreground">
                      <span>Scanned: {pdfPages.filter((p) => p.ocrText).length} / {pdfPages.length}</span>
                      <span>
                        {Math.round((pdfPages.filter((p) => p.ocrText).length / pdfPages.length) * 100)}%
                      </span>
                    </div>
                  </div>
                )}

                {isCompilingSearchablePdf && (
                  <div className="p-3 bg-primary/5 rounded-xl border border-primary/20 space-y-1.5">
                    <p className="text-[11px] font-bold text-primary flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Compiling PDF Layer
                    </p>
                    <p className="text-[10px] text-muted-foreground font-mono">{compileMessage}</p>
                  </div>
                )}

                {activePage.isOcrError && (
                  <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>OCR Recognition failed for Page {activePage.pageNum}. Please try again.</span>
                  </div>
                )}
              </div>

              {/* Extracted Text Board */}
              <div className="glass-panel border border-border rounded-3xl p-5 bg-card/30 space-y-4 flex flex-col min-h-[350px]">
                {/* Tabs */}
                <div className="flex border-b border-border pb-2 justify-between items-center">
                  <div className="flex gap-4">
                    <button
                      onClick={() => setTextTab("current")}
                      className={`text-xs font-bold pb-2 border-b-2 -mb-[10px] transition-colors ${
                        textTab === "current"
                          ? "border-primary text-primary"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Active Page ({activePage.pageNum})
                    </button>
                    <button
                      onClick={() => setTextTab("all")}
                      className={`text-xs font-bold pb-2 border-b-2 -mb-[10px] transition-colors ${
                        textTab === "all"
                          ? "border-primary text-primary"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      All Pages Text
                    </button>
                  </div>

                  {/* Tab Quick Actions */}
                  {textTab === "current" && activePage.ocrText && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleCopyText(activePage.ocrText || "", false)}
                        className="p-1.5 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                        title="Copy text"
                      >
                        {copiedPage ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() => handleDownloadTextFile(activePage.ocrText || "", `page_${activePage.pageNum}_ocr.txt`)}
                        className="p-1.5 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                        title="Download txt file"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {textTab === "all" && pdfPages.some(p => p.ocrText) && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleCopyText(getAllConcatenatedText(), true)}
                        className="p-1.5 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                        title="Copy all text"
                      >
                        {copiedAll ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() => handleDownloadTextFile(getAllConcatenatedText(), `${file.name.replace(/\.[^/.]+$/, "")}_extracted.txt`)}
                        className="p-1.5 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                        title="Download all txt"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Text Viewports */}
                <div className="flex-1 flex flex-col justify-center min-h-[220px]">
                  {textTab === "current" && (
                    <>
                      {activePage.ocrText !== null ? (
                        <div className="flex flex-col flex-1 gap-1.5">
                          <span className="text-[10px] text-muted-foreground font-semibold uppercase select-none">You can edit the extracted text below:</span>
                          <textarea
                            value={activePage.ocrText}
                            onChange={handlePageTextChange}
                            className="flex-1 w-full text-xs bg-muted/20 border border-border rounded-xl p-3 resize-none focus:outline-none font-mono focus:ring-1 focus:ring-primary min-h-[220px]"
                            placeholder="Extracted text will appear here..."
                          />
                        </div>
                      ) : (
                        <div className="text-center py-10 space-y-2 select-none">
                          <FileText className="w-8 h-8 text-muted-foreground/60 mx-auto" />
                          <h4 className="font-semibold text-xs text-foreground">No text scanned yet</h4>
                          <p className="text-[11px] text-muted-foreground max-w-[200px] mx-auto">
                            Click &ldquo;Scan Current&rdquo; or &ldquo;Scan All Pages&rdquo; to analyze this page layout.
                          </p>
                        </div>
                      )}
                    </>
                  )}

                  {textTab === "all" && (
                    <>
                      {pdfPages.some(p => p.ocrText) ? (
                        <textarea
                          readOnly
                          value={getAllConcatenatedText()}
                          className="flex-1 w-full text-xs bg-muted/10 border border-border rounded-xl p-3 resize-none focus:outline-none font-mono min-h-[220px]"
                          placeholder="Extracted text from all pages..."
                        />
                      ) : (
                        <div className="text-center py-10 space-y-2 select-none">
                          <FileText className="w-8 h-8 text-muted-foreground/60 mx-auto" />
                          <h4 className="font-semibold text-xs text-foreground">No multi-page text</h4>
                          <p className="text-[11px] text-muted-foreground max-w-[200px] mx-auto">
                            Scanned page contents from all pages will combine here.
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
