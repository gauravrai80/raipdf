"use client";

import { useState, useEffect } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { AppButton } from "@/components/ui/AppButton";
import { 
  Languages, FileText, FileDown, ArrowLeft, Loader2, Sparkles, 
  Copy, Download, ZoomIn, ZoomOut, Check, 
  Globe, RefreshCw, ChevronLeft, ChevronRight, Scan
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { recordHistory } from "@/lib/utils";
import Tesseract from "tesseract.js";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

interface TranslatePage {
  id: string;
  pageNum: number;
  imageUrl: string;
  width: number;
  height: number;
  extractedText: string;
  translatedText: string | null;
  isScanned: boolean;
  isTranslating: boolean;
  isOcrRunning: boolean;
  ocrProgress: number;
}

const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "hi", name: "Hindi (हिन्दी)" },
  { code: "es", name: "Spanish (Español)" },
  { code: "fr", name: "French (Français)" },
  { code: "de", name: "German (Deutsch)" },
  { code: "ar", name: "Arabic (العربية)" },
  { code: "zh-CN", name: "Chinese (中文)" },
  { code: "ja", name: "Japanese (日本語)" },
  { code: "pt", name: "Portuguese (Português)" },
  { code: "ru", name: "Russian (Русский)" },
  { code: "it", name: "Italian (Italiano)" },
];

const TESSERACT_LANG_MAP: Record<string, string> = {
  en: "eng",
  hi: "hin",
  es: "spa",
  fr: "fra",
  de: "deu",
  ar: "ara",
  "zh-CN": "chi_sim",
  ja: "jpn",
  pt: "por",
  ru: "rus",
  it: "ita",
};

export default function TranslatePdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [pdfPages, setPdfPages] = useState<TranslatePage[]>([]);
  const [currentPageId, setCurrentPageId] = useState<string | null>(null);
  const [sourceLanguage, setSourceLanguage] = useState<string>("en");
  const [targetLanguage, setTargetLanguage] = useState<string>("hi");
  
  // App states
  const [isExtractingPdf, setIsExtractingPdf] = useState(false);
  const [extractProgress, setExtractProgress] = useState("");
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [isCompilingPdf, setIsCompilingPdf] = useState(false);
  
  // UI states
  const [zoom, setZoom] = useState(100);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileTab, setMobileTab] = useState<"preview" | "translate">("preview");
  const [textTab, setTextTab] = useState<"original" | "translated">("translated");
  const [copiedPage, setCopiedPage] = useState(false);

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

  // PDF Page Extraction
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

      const pagesList: TranslatePage[] = [];

      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        setExtractProgress(`Reading text & rendering page ${pageNum} of ${totalPages}...`);
        
        const page = await pdf.getPage(pageNum);
        
        // 1. Attempt digital text layer extraction
        const textContent = await page.getTextContent();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const textItems = textContent.items as any[];
        const extractedText = textItems.map(item => item.str).join(" ");
        const isScanned = extractedText.trim().length < 10; // Empty text layer implies scanned document

        // 2. Render layout image (for preview & potential OCR fallback)
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Could not get canvas context");
        
        await page.render({
          canvasContext: ctx,
          viewport: viewport
        }).promise;
        
        const imageUrl = canvas.toDataURL("image/jpeg", 0.85);
        
        pagesList.push({
          id: `page-${pageNum}-${Math.random().toString(36).substring(5)}`,
          pageNum,
          imageUrl,
          width: viewport.width,
          height: viewport.height,
          extractedText: isScanned ? "" : extractedText,
          translatedText: null,
          isScanned,
          isTranslating: false,
          isOcrRunning: false,
          ocrProgress: 0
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

  // Helper: Perform OCR on a scanned page
  const runOcrOnPage = async (pageId: string) => {
    const page = pdfPages.find(p => p.id === pageId);
    if (!page) return "";

    setPdfPages(prev => prev.map(p => p.id === pageId ? {
      ...p,
      isOcrRunning: true,
      ocrProgress: 0
    } : p));

    try {
      const tessLang = TESSERACT_LANG_MAP[sourceLanguage] || "eng";
      const result = await Tesseract.recognize(page.imageUrl, tessLang, {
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
      setPdfPages(prev => prev.map(p => p.id === pageId ? {
        ...p,
        extractedText: text,
        isOcrRunning: false,
        ocrProgress: 100
      } : p));
      return text;
    } catch (err) {
      console.error("OCR failure:", err);
      setPdfPages(prev => prev.map(p => p.id === pageId ? {
        ...p,
        isOcrRunning: false,
        ocrProgress: 0
      } : p));
      throw err;
    }
  };

  // Helper: Perform translation for a page
  const translatePageHelper = async (pageId: string) => {
    const page = pdfPages.find(p => p.id === pageId);
    if (!page) return;

    setPdfPages(prev => prev.map(p => p.id === pageId ? { ...p, isTranslating: true } : p));

    try {
      let textToTranslate = page.extractedText;

      // Fallback to OCR if scanned and not yet extracted
      if (page.isScanned && textToTranslate.trim() === "") {
        toast.info(`Page ${page.pageNum} is scanned. Running text recognition first...`);
        textToTranslate = await runOcrOnPage(pageId);
      }

      if (textToTranslate.trim() === "") {
        setPdfPages(prev => prev.map(p => p.id === pageId ? {
          ...p,
          translatedText: "[Empty page - no text detected]",
          isTranslating: false
        } : p));
        return;
      }

      // Google Translate free public API (supports up to 5,000 characters per page)
      const res = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLanguage}&tl=${targetLanguage}&dt=t&q=${encodeURIComponent(textToTranslate)}`);
      if (!res.ok) throw new Error("Translation failed");
      const data = await res.json();
      
      if (data && data[0]) {
        const translated = data[0]
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .filter((x: any) => x && x[0])
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .map((x: any) => x[0])
          .join("");
        
        setPdfPages(prev => prev.map(p => p.id === pageId ? {
          ...p,
          translatedText: translated,
          isTranslating: false
        } : p));
      } else {
        throw new Error("Translation response was empty");
      }
    } catch (error) {
      console.error("Translation error:", error);
      setPdfPages(prev => prev.map(p => p.id === pageId ? { ...p, isTranslating: false } : p));
      throw error;
    }
  };

  // Trigger: Translate active page
  const handleTranslateActivePage = async () => {
    if (!activePage) return;
    try {
      await translatePageHelper(activePage.id);
      toast.success(`Page ${activePage.pageNum} translated successfully!`);
    } catch {
      toast.error(`Translation failed on page ${activePage.pageNum}.`);
    }
  };

  // Trigger: Translate all pages sequentially
  const handleTranslateAllPages = async () => {
    if (pdfPages.length === 0) return;
    setIsBatchRunning(true);

    try {
      for (let i = 0; i < pdfPages.length; i++) {
        const page = pdfPages[i];
        setCurrentPageId(page.id); // Bring page into active view
        await translatePageHelper(page.id);
      }
      toast.success("All pages translated successfully!");
    } catch (err) {
      console.error("Batch translation error:", err);
      toast.error("Batch translation completed with some failures.");
    } finally {
      setIsBatchRunning(false);
    }
  };

  // Trigger: Compile A4 PDF document containing translated text
  const handleDownloadTranslatedPdf = async () => {
    if (pdfPages.length === 0 || !file) return;

    setIsCompilingPdf(true);
    try {
      const pdfDoc = await PDFDocument.create();
      const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

      // Standard A4 dimensions
      const pageW = 595.27;
      const pageH = 841.89;

      // Check if we need canvas rendering for complex scripts (non-Latin)
      const needsCanvasRender = ["hi", "ar", "ru", "ja", "zh-CN"].includes(targetLanguage);

      for (let i = 0; i < pdfPages.length; i++) {
        const page = pdfPages[i];

        if (needsCanvasRender) {
          // Render page to canvas using browser's native text shaping engine
          const scale = 2; // high res
          const canvas = document.createElement("canvas");
          canvas.width = pageW * scale;
          canvas.height = pageH * scale;
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Could not get canvas context");

          // Background
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // Font Stack supporting Hindi, Arabic, Chinese, Japanese, Russian, etc.
          const fontStack = "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans Devanagari', 'Noto Sans Arabic', 'Noto Sans SC', 'Noto Sans JP', sans-serif";
          
          // Draw Header
          ctx.fillStyle = "#888888";
          ctx.font = `${9 * scale}px ${fontStack}`;
          ctx.fillText(`Page ${page.pageNum} - Translation (${targetLanguage.toUpperCase()})`, 40 * scale, 40 * scale);

          const text = page.translatedText || "[No translation generated for this page]";
          
          // Draw Main Text
          ctx.fillStyle = "#000000";
          ctx.font = `${11 * scale}px ${fontStack}`;
          const fontSize = 11 * scale;
          const lineHeight = 16 * scale;
          const margin = 40 * scale;
          const maxWidth = canvas.width - margin * 2;
          let yPosition = 70 * scale;

          // Word wrapper
          const wordsList = text.split(/\s+/);
          let line = "";

          for (const word of wordsList) {
            const testLine = line + (line ? " " : "") + word;
            const testWidth = ctx.measureText(testLine).width;
            
            if (testWidth > maxWidth) {
              ctx.fillText(line, margin, yPosition);
              line = word;
              yPosition += lineHeight;
              
              if (yPosition > canvas.height - margin) {
                break; // Page overflow
              }
            } else {
              line = testLine;
            }
          }
          
          if (line && yPosition <= canvas.height - margin) {
            ctx.fillText(line, margin, yPosition);
          }

          // Convert canvas to ArrayBuffer
          const imageBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
            canvas.toBlob((blob) => {
              if (!blob) {
                reject(new Error("Canvas blob conversion failed"));
                return;
              }
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result as ArrayBuffer);
              reader.onerror = reject;
              reader.readAsArrayBuffer(blob);
            }, "image/jpeg", 0.95);
          });

          // Embed image into PDF
          const embeddedImg = await pdfDoc.embedJpg(imageBuffer);
          const pdfPage = pdfDoc.addPage([pageW, pageH]);
          pdfPage.drawImage(embeddedImg, {
            x: 0,
            y: 0,
            width: pageW,
            height: pageH
          });
        } else {
          // Standard text-based PDF page compilation
          const pdfPage = pdfDoc.addPage([pageW, pageH]);
          
          // Draw Header
          pdfPage.drawText(`Page ${page.pageNum} - Translation (${targetLanguage.toUpperCase()})`, {
            x: 40,
            y: pageH - 40,
            size: 9,
            font: helveticaFont,
            color: rgb(0.5, 0.5, 0.5),
          });

          const text = page.translatedText || "[No translation generated for this page]";
          
          // Simple word wrapper
          const wordsList = text.split(/\s+/);
          let line = "";
          let yPosition = pageH - 70;
          const margin = 40;
          const maxWidth = pageW - margin * 2;
          const fontSize = 11;
          const lineHeight = 16;

          for (const word of wordsList) {
            const testLine = line + (line ? " " : "") + word;
            const testWidth = helveticaFont.widthOfTextAtSize(testLine, fontSize);
            
            if (testWidth > maxWidth) {
              pdfPage.drawText(line, {
                x: margin,
                y: yPosition,
                size: fontSize,
                font: helveticaFont,
              });
              line = word;
              yPosition -= lineHeight;
              
              if (yPosition < margin) {
                break;
              }
            } else {
              line = testLine;
            }
          }
          
          if (line && yPosition >= margin) {
            pdfPage.drawText(line, {
              x: margin,
              y: yPosition,
              size: fontSize,
              font: helveticaFont,
            });
          }
        }
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
      const downloadUrl = URL.createObjectURL(blob);
      
      const downloadElement = document.createElement("a");
      downloadElement.href = downloadUrl;
      downloadElement.download = `${file.name.replace(/\.[^/.]+$/, "")}_translated_${targetLanguage}.pdf`;
      document.body.appendChild(downloadElement);
      downloadElement.click();
      document.body.removeChild(downloadElement);
      URL.revokeObjectURL(downloadUrl);
      
      toast.success("Translated PDF document compiled and downloaded!");
      recordHistory("Translate PDF");
    } catch (error) {
      console.error("PDF generation error:", error);
      toast.error("Failed to compile translated PDF.");
    } finally {
      setIsCompilingPdf(false);
    }
  };

  // Actions: Extracted and translated text management
  const handleCopyText = (text: string, isAll: boolean) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success("Text copied to clipboard!");
    if (isAll) {
      // No-op for all text copy indicators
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

  const handleTranslatedTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!activePage) return;
    const val = e.target.value;
    setPdfPages(prev => prev.map(p => p.id === activePage.id ? { ...p, translatedText: val } : p));
  };

  const getAllConcatenatedTranslation = () => {
    return pdfPages
      .map(p => p.translatedText 
        ? `--- Page ${p.pageNum} ---\n${p.translatedText}` 
        : `--- Page ${p.pageNum} ---\n[No translation generated yet]`
      )
      .join("\n\n");
  };

  // Page navigations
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
              <Languages className="w-7 h-7 text-primary" />
              Translate PDF
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Translate scanned or digital PDF text layout elements into 10+ target languages.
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
          <h2 className="text-xl font-bold">Importing document pages...</h2>
          <p className="text-muted-foreground text-sm max-w-sm">
            {extractProgress}
          </p>
          <div className="w-full max-w-xs bg-secondary h-1.5 rounded-full overflow-hidden">
            <div className="bg-primary h-full rounded-full animate-pulse" style={{ width: "100%" }} />
          </div>
        </div>
      )}

      {/* Upload Zone */}
      {!file && !isExtractingPdf && (
        <div className="py-12">
          <UploadZone
            onUpload={handleUpload}
            maxFiles={1}
            accept={{ "application/pdf": [".pdf"] }}
            title="Upload your PDF to translate"
            description="Drag & drop your PDF file here"
          />

          <div className="max-w-4xl mx-auto mt-12 grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
            <div className="glass-panel border border-border p-6 rounded-2xl bg-card/40 space-y-4">
              <h2 className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                What can this tool do?
              </h2>
              <ul className="space-y-3 text-xs sm:text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                  <span><strong>AI PDF translation:</strong> Instantly translates digital PDF text, or performs OCR on scanned pages first, then translates.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                  <span><strong>Translate to Hindi & more:</strong> Converts documents into Hindi, Spanish, French, German, Arabic, Chinese, Japanese, etc.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                  <span><strong>Download translated PDF:</strong> Generates a clean A4 PDF file populated with the final translated text layout.</span>
                </li>
              </ul>
            </div>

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
                    <span className="font-bold text-foreground">Upload document:</span>
                    <p className="text-xs mt-0.5">Upload any scanned or digital PDF document.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    2
                  </div>
                  <div>
                    <span className="font-bold text-foreground">Select target language:</span>
                    <p className="text-xs mt-0.5">Choose the language you want to translate the text into (e.g. Hindi).</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    3
                  </div>
                  <div>
                    <span className="font-bold text-foreground">Translate and download:</span>
                    <p className="text-xs mt-0.5">Click &ldquo;Translate Page&rdquo; or &ldquo;Translate All&rdquo;, then download your results as a text file or translated PDF.</p>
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
          {/* File details & target language selector */}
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

            {/* Translation Selectors */}
            <div className="flex flex-wrap items-center gap-4 self-start sm:self-center">
              {/* Source Language */}
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-muted-foreground" />
                <span className="text-xs font-semibold text-muted-foreground uppercase mr-1">From:</span>
                <select
                  value={sourceLanguage}
                  onChange={(e) => setSourceLanguage(e.target.value)}
                  disabled={isBatchRunning || activePage.isTranslating}
                  className="bg-secondary dark:bg-zinc-800 border border-border text-foreground rounded-lg text-xs font-semibold px-3 py-1.5 focus:ring-1 focus:ring-primary focus:outline-none"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>{l.name}</option>
                  ))}
                </select>
              </div>

              {/* Target Language */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground uppercase mr-1">To:</span>
                <select
                  value={targetLanguage}
                  onChange={(e) => setTargetLanguage(e.target.value)}
                  disabled={isBatchRunning || activePage.isTranslating}
                  className="bg-secondary dark:bg-zinc-800 border border-border text-foreground rounded-lg text-xs font-semibold px-3 py-1.5 focus:ring-1 focus:ring-primary focus:outline-none"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>{l.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Mobile Tabs Swapper */}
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
                onClick={() => setMobileTab("translate")}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                  mobileTab === "translate" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
                }`}
              >
                Translation Pane
              </button>
            </div>
          )}

          {/* Grid Layout Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left column: Previewer */}
            <div className={`lg:col-span-7 xl:col-span-8 space-y-4 ${isMobile && mobileTab !== "preview" ? "hidden" : "block"}`}>
              <div className="glass-panel border border-border rounded-3xl overflow-hidden bg-card/30 flex flex-col">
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

                  {/* Zoom */}
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setZoom(z => Math.max(50, z - 25))}
                      className="h-8 w-8 rounded-lg"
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

                {/* View Image container */}
                <div className="p-6 flex bg-zinc-950/20 dark:bg-zinc-900/40 relative max-h-[550px] min-h-[350px] overflow-auto">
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

                    {/* Scanning OCR indicator overlay */}
                    {activePage.isOcrRunning && (
                      <div className="absolute inset-0 overflow-hidden pointer-events-none">
                        <div className="absolute inset-x-0 h-1.5 bg-green-500 shadow-[0_0_15px_#22c55e] animate-scanline" />
                        <div className="absolute inset-0 bg-green-500/5" />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Horizontal Page Strip */}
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
                      
                      {page.isTranslating && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        </div>
                      )}
                      {page.translatedText && !page.isTranslating && (
                        <div className="absolute top-1 right-1 bg-green-500 rounded-full p-0.5 text-white shadow-sm">
                          <Check className="w-2.5 h-2.5" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right column: Translation controls & textpane */}
            <div className={`lg:col-span-5 xl:col-span-4 space-y-4 ${isMobile && mobileTab !== "translate" ? "hidden" : "block"}`}>
              {/* Translate controls card */}
              <div className="glass-panel border border-border rounded-3xl p-5 bg-card/30 space-y-4">
                <h3 className="text-sm font-bold flex items-center gap-2 text-foreground">
                  <Sparkles className="w-4 h-4 text-primary" />
                  AI Translation Actions
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <AppButton
                    variant="secondary"
                    onClick={handleTranslateActivePage}
                    disabled={isBatchRunning || activePage.isTranslating || activePage.isOcrRunning}
                    className="text-xs h-10 gap-1.5 font-bold"
                  >
                    {activePage.isTranslating || activePage.isOcrRunning ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Translating...</span>
                      </>
                    ) : (
                      <>
                        <Languages className="w-4 h-4 text-primary" />
                        <span>Translate Page</span>
                      </>
                    )}
                  </AppButton>

                  <AppButton
                    variant="primary"
                    onClick={handleTranslateAllPages}
                    disabled={isBatchRunning || activePage.isTranslating || activePage.isOcrRunning}
                    className="text-xs h-10 gap-1.5 font-bold"
                  >
                    {isBatchRunning ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Running All...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Translate All</span>
                      </>
                    )}
                  </AppButton>
                </div>

                <AppButton
                  variant="secondary"
                  onClick={handleDownloadTranslatedPdf}
                  disabled={isCompilingPdf || isBatchRunning || activePage.isTranslating}
                  className="w-full text-xs h-11 gap-2 font-bold border-primary/20 hover:border-primary/50 text-primary hover:bg-primary/5"
                >
                  {isCompilingPdf ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Compiling PDF document...</span>
                    </>
                  ) : (
                    <>
                      <FileDown className="w-4 h-4" />
                      <span>Download Translated PDF</span>
                    </>
                  )}
                </AppButton>

                {/* Progress bars */}
                {activePage.isOcrRunning && (
                  <div className="space-y-1.5 p-3 bg-secondary/50 rounded-xl border border-border/60 animate-pulse">
                    <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                      <span>Recognizing text (OCR)...</span>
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

                {activePage.isTranslating && !activePage.isOcrRunning && (
                  <div className="space-y-1.5 p-3 bg-primary/5 rounded-xl border border-primary/10 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
                    <span className="text-[10px] text-muted-foreground font-mono">Translating page {activePage.pageNum} content...</span>
                  </div>
                )}

                {isBatchRunning && (
                  <div className="space-y-2 p-3 bg-secondary/50 rounded-xl border border-border/60">
                    <p className="text-[11px] font-bold text-primary flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Batch Translation Running
                    </p>
                    <div className="w-full bg-secondary dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-primary h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.round(
                            (pdfPages.filter((p) => p.translatedText).length / pdfPages.length) * 100
                          )}%`
                        }}
                      />
                    </div>
                    <div className="flex justify-between text-[9px] font-mono text-muted-foreground">
                      <span>Completed: {pdfPages.filter((p) => p.translatedText).length} / {pdfPages.length}</span>
                      <span>
                        {Math.round((pdfPages.filter((p) => p.translatedText).length / pdfPages.length) * 100)}%
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Text Area Boards */}
              <div className="glass-panel border border-border rounded-3xl p-5 bg-card/30 space-y-4 flex flex-col min-h-[350px]">
                {/* Tabs */}
                <div className="flex border-b border-border pb-2 justify-between items-center">
                  <div className="flex gap-4">
                    <button
                      onClick={() => setTextTab("translated")}
                      className={`text-xs font-bold pb-2 border-b-2 -mb-[10px] transition-colors ${
                        textTab === "translated"
                          ? "border-primary text-primary"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Translated (Page {activePage.pageNum})
                    </button>
                    <button
                      onClick={() => setTextTab("original")}
                      className={`text-xs font-bold pb-2 border-b-2 -mb-[10px] transition-colors ${
                        textTab === "original"
                          ? "border-primary text-primary"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Original Layout Text
                    </button>
                  </div>

                  {/* Actions */}
                  {textTab === "translated" && activePage.translatedText && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleCopyText(activePage.translatedText || "", false)}
                        className="p-1.5 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                        title="Copy text"
                      >
                        {copiedPage ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() => handleDownloadTextFile(activePage.translatedText || "", `page_${activePage.pageNum}_translated.txt`)}
                        className="p-1.5 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                        title="Download txt file"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {textTab === "original" && activePage.extractedText && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleCopyText(activePage.extractedText, false)}
                        className="p-1.5 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                        title="Copy original"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Viewports */}
                <div className="flex-1 flex flex-col justify-center min-h-[220px]">
                  {textTab === "translated" && (
                    <>
                      {activePage.translatedText !== null ? (
                        <div className="flex flex-col flex-1 gap-1.5">
                          <span className="text-[10px] text-muted-foreground font-semibold uppercase select-none">You can edit the translation below:</span>
                          <textarea
                            value={activePage.translatedText}
                            onChange={handleTranslatedTextChange}
                            className="flex-1 w-full text-xs bg-muted/20 border border-border rounded-xl p-3 resize-none focus:outline-none font-mono focus:ring-1 focus:ring-primary min-h-[220px]"
                          />
                        </div>
                      ) : (
                        <div className="text-center py-10 space-y-2 select-none">
                          <Languages className="w-8 h-8 text-muted-foreground/60 mx-auto animate-pulse" />
                          <h4 className="font-semibold text-xs text-foreground">No translation generated</h4>
                          <p className="text-[11px] text-muted-foreground max-w-[200px] mx-auto">
                            Click &ldquo;Translate Page&rdquo; or &ldquo;Translate All&rdquo; to begin translating this PDF layout.
                          </p>
                        </div>
                      )}
                    </>
                  )}

                  {textTab === "original" && (
                    <>
                      {activePage.extractedText ? (
                        <textarea
                          readOnly
                          value={activePage.extractedText}
                          className="flex-1 w-full text-xs bg-muted/10 border border-border rounded-xl p-3 resize-none focus:outline-none font-mono min-h-[220px]"
                        />
                      ) : (
                        <div className="text-center py-10 space-y-2 select-none">
                          <FileText className="w-8 h-8 text-muted-foreground/60 mx-auto" />
                          <h4 className="font-semibold text-xs text-foreground">No text content</h4>
                          <p className="text-[11px] text-muted-foreground max-w-[200px] mx-auto">
                            Scanned or digital layout text will extract and display here when translation is triggered.
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </div>
                
                {/* Global Compiled Download Button */}
                {textTab === "translated" && pdfPages.some(p => p.translatedText) && (
                  <Button
                    variant="outline"
                    onClick={() => handleDownloadTextFile(getAllConcatenatedTranslation(), `${file.name.replace(/\.[^/.]+$/, "")}_translated.txt`)}
                    className="w-full text-xs h-9 gap-1.5 mt-2"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download All Translated Text (.TXT)
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
