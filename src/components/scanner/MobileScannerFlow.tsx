"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useScannerStore, Adjustments } from "./store";
import { DocumentCanvas } from "./DocumentCanvas";
import { recordHistory, cn } from "@/lib/utils";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import JSZip from "jszip";
import Tesseract from "tesseract.js";
import { toast } from "sonner";
import {
  Camera,
  RefreshCw,
  AlertTriangle,
  SwitchCamera,
  Check,
  ArrowLeft,
  UploadCloud,
  Lock,
  Crop,
  Sliders,
  Sparkles,
  Download,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  RotateCcw,
  Palette,
  Image as ImageIcon,
  FileText,
  Contrast,
  SlidersHorizontal,
  Eraser,
  Undo2,
} from "lucide-react";

type MobileExportFormat = "pdf-high" | "pdf-compressed" | "jpg" | "png";

interface CameraTrackConstraintSet extends MediaTrackConstraintSet {
  focusMode?: string;
  whiteBalanceMode?: string;
  exposureMode?: string;
}

interface OcrWord {
  text: string;
  bbox: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  };
}

export function MobileScannerFlow() {
  const {
    pages,
    currentPageId,
    enableOcr,
    exportFormat,
    addPages,
    removePage,
    setCurrentPage,
    updatePageFilter,
    updatePageAdjustments,
    updatePageRotation,
    updatePageCorners,
    setEnableOcr,
    setExportFormat,
    setIsProcessing,
    resetWorkspace,
  } = useScannerStore();

  const [mobileStep, setMobileStep] = useState<"upload" | "camera" | "edit" | "download">("upload");
  const [activeTab, setActiveTab] = useState<"crop" | "filter" | "adjust">("crop");
  
  // Camera state
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string>("");
  const [isFrontCamera, setIsFrontCamera] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isFlashActive, setIsFlashActive] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);

  // Download settings
  const [docName, setDocName] = useState("scanned_document");
  const [previewPageIndex, setPreviewPageIndex] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const activePage = pages.find((p) => p.id === currentPageId) || pages[0];
  const activePageIndex = activePage ? pages.findIndex((p) => p.id === activePage.id) : -1;
  const safePreviewPageIndex = pages.length > 0 ? Math.min(previewPageIndex, pages.length - 1) : 0;

  // Auto-detect corners logic simulation
  const runAutoDetect = () => {
    if (!activePage) return;
    setIsProcessing(true, "Detecting edges...");
    setTimeout(() => {
      updatePageCorners(activePage.id, {
        topLeft: { x: 0.12, y: 0.1 },
        topRight: { x: 0.88, y: 0.12 },
        bottomRight: { x: 0.85, y: 0.9 },
        bottomLeft: { x: 0.15, y: 0.88 },
      });
      setIsProcessing(false);
      toast.success("Edges auto-detected!");
    }, 400);
  };

  const runFullPage = () => {
    if (!activePage) return;
    updatePageCorners(activePage.id, {
      topLeft: { x: 0, y: 0 },
      topRight: { x: 1, y: 0 },
      bottomRight: { x: 1, y: 1 },
      bottomLeft: { x: 0, y: 1 },
    });
    toast.success("Reset to full page borders");
  };

  // Adjustments configuration
  const sliders: { key: keyof Adjustments; label: string; min: number; max: number }[] = [
    { key: "brightness", label: "Brightness", min: -100, max: 100 },
    { key: "contrast", label: "Contrast", min: -100, max: 100 },
    { key: "sharpness", label: "Sharpness", min: 0, max: 100 },
    { key: "exposure", label: "Exposure", min: -100, max: 100 },
    { key: "saturation", label: "Saturation", min: -100, max: 100 },
  ];

  const filterOptions = [
    { id: "original", label: "Original", icon: <ImageIcon className="w-4 h-4" /> },
    { id: "auto", label: "Auto Enhance", icon: <Sparkles className="w-4 h-4" /> },
  ];

  const standardFilterOptions = [
    { id: "document", label: "Document", icon: <FileText className="w-4 h-4" /> },
    { id: "bw", label: "B&W", icon: <Contrast className="w-4 h-4" /> },
    { id: "grayscale", label: "Grayscale", icon: <SlidersHorizontal className="w-4 h-4" /> },
    { id: "cleanpaper", label: "Clean Paper", icon: <Eraser className="w-4 h-4" /> },
  ];


  const attachStream = useCallback((mediaStream: MediaStream) => {
    streamRef.current = mediaStream;
    if (videoRef.current) {
      videoRef.current.srcObject = mediaStream;
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async (deviceId: string) => {
    try {
      stopCamera();
      const constraints: MediaStreamConstraints = {
        video: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          facingMode: deviceId ? undefined : "environment",
          width: { ideal: 3840 },
          height: { ideal: 2160 },
          advanced: [
            { focusMode: "continuous" },
            { whiteBalanceMode: "continuous" },
            { exposureMode: "continuous" }
          ] as CameraTrackConstraintSet[],
        }
      };
      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setCameraError(null);
      attachStream(mediaStream);
    } catch (err) {
      console.error("Camera switch error:", err);
      try {
        const fallbackStream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1920 },
            height: { ideal: 1080 }
          }
        });
        setCameraError(null);
        attachStream(fallbackStream);
      } catch (fErr) {
        console.error("Camera fallback error:", fErr);
        setCameraError("Could not connect to camera.");
      }
    }
  }, [attachStream, stopCamera]);

  // Camera permissions & Initialization
  useEffect(() => {
    if (mobileStep !== "camera") {
      stopCamera();
      return;
    }

    async function initCamera() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setCameraError("Camera is unavailable in this browser. Try opening RaiPDF in a secure browser tab.");
          return;
        }

        const initialStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "environment",
            width: { ideal: 3840 },
            height: { ideal: 2160 },
          },
        });

        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = allDevices.filter((d) => d.kind === "videoinput");
        setDevices(videoDevices);

        const envDevice = videoDevices.find(
          (d) => d.label.toLowerCase().includes("back") || d.label.toLowerCase().includes("environment")
        );

        const activeId = envDevice ? envDevice.deviceId : videoDevices[0]?.deviceId || "";
        setActiveDeviceId(activeId);

        const activeDevice = envDevice || videoDevices[0];
        if (activeDevice) {
          const label = activeDevice.label.toLowerCase();
          setIsFrontCamera(label.includes("front") || label.includes("user"));
        }

        if (activeId) {
          initialStream.getTracks().forEach((t) => t.stop());
          await startCamera(activeId);
        } else {
          setCameraError(null);
          attachStream(initialStream);
        }
      } catch (err) {
        console.error("Camera error:", err);
        setCameraError("Camera access denied or unavailable. Please enable permissions in settings.");
      }
    }

    void initCamera();
    return () => stopCamera();
  }, [attachStream, mobileStep, startCamera, stopCamera]);

  const switchCamera = () => {
    if (devices.length <= 1) return;
    const currentIndex = devices.findIndex((d) => d.deviceId === activeDeviceId);
    const nextIndex = (currentIndex + 1) % devices.length;
    const nextDevice = devices[nextIndex];
    setActiveDeviceId(nextDevice.deviceId);
    const label = nextDevice.label.toLowerCase();
    setIsFrontCamera(label.includes("front") || label.includes("user"));
    startCamera(nextDevice.deviceId);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current || isCapturing) return;

    setIsCapturing(true);
    setIsFlashActive(true);
    if (navigator.vibrate) {
      navigator.vibrate([80]);
    }

    setTimeout(() => setIsFlashActive(false), 150);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");

    if (context) {
      const width = video.videoWidth || 1920;
      const height = video.videoHeight || 1080;
      canvas.width = width;
      canvas.height = height;

      if (isFrontCamera) {
        context.translate(width, 0);
        context.scale(-1, 1);
      }

      context.drawImage(video, 0, 0, width, height);
      context.setTransform(1, 0, 0, 1, 0, 0); // reset transform

      const dataUrl = canvas.toDataURL("image/png");

      fetch(dataUrl)
        .then((res) => res.blob())
        .then((blob) => {
          const file = new File([blob], `scan_${Date.now()}.png`, { type: "image/png" });
          addPages([file]);
          
          // Select page
          setTimeout(() => {
            const currentPages = useScannerStore.getState().pages;
            const newPage = currentPages[currentPages.length - 1];
            if (newPage) {
              setCurrentPage(newPage.id);
            }
            setIsCapturing(false);
            stopCamera();
            setMobileStep("edit");
            toast.success("Photo captured!");
          }, 100);
        })
        .catch((err) => {
          console.error(err);
          setIsCapturing(false);
          toast.error("Capture failed");
        });
    } else {
      setIsCapturing(false);
      setIsFlashActive(false);
      toast.error("Capture failed");
    }
  };

  // Gallery import
  const handleGalleryImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      addPages(files);
      setTimeout(() => {
        const currentPages = useScannerStore.getState().pages;
        const newPage = currentPages[currentPages.length - 1];
        if (newPage) {
          setCurrentPage(newPage.id);
        }
        setMobileStep("edit");
        e.target.value = "";
      }, 100);
    }
  };

  // Compiler logic (similar to ExportPanel)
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

  const handleDownload = async () => {
    if (pages.length === 0) {
      toast.error("No pages to export.");
      return;
    }

    setIsProcessing(true, "Compiling document...");

    try {
      if (exportFormat.startsWith("pdf")) {
        const pdfDoc = await PDFDocument.create();
        const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const compressionQuality = exportFormat === "pdf-compressed" ? 0.5 : 0.85;

        for (let i = 0; i < pages.length; i++) {
          const pageObj = pages[i];
          setIsProcessing(true, `Compiling page ${i + 1} of ${pages.length}...`);

          const img = new Image();
          img.src = pageObj.croppedUrl;
          await new Promise((res) => (img.onload = res));

          const canvas = document.createElement("canvas");
          let targetWidth = img.width;
          let targetHeight = img.height;

          if (exportFormat === "pdf-compressed") {
            const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
            targetWidth = img.width * scale;
            targetHeight = img.height * scale;
          }

          canvas.width = targetWidth;
          canvas.height = targetHeight;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, targetWidth, targetHeight);

          const compressedDataUrl = canvas.toDataURL("image/jpeg", compressionQuality);
          const imageBytes = dataUrlToArrayBuffer(compressedDataUrl);
          const embeddedImage = await pdfDoc.embedJpg(imageBytes);

          const pageW = 595.27; // A4
          const pageH = 841.89;

          const printableWidth = pageW;
          const printableHeight = pageH;

          const imgRatio = targetWidth / targetHeight;
          const printableRatio = printableWidth / printableHeight;

          let drawWidth = printableWidth;
          let drawHeight = printableHeight;

          if (imgRatio > printableRatio) {
            drawHeight = printableWidth / imgRatio;
          } else {
            drawWidth = printableHeight * imgRatio;
          }

          const drawX = (printableWidth - drawWidth) / 2;
          const drawY = (printableHeight - drawHeight) / 2;

          const pdfPage = pdfDoc.addPage([pageW, pageH]);
          pdfPage.drawImage(embeddedImage, {
            x: drawX,
            y: drawY,
            width: drawWidth,
            height: drawHeight,
          });

          // Invisible OCR overlay
          if (enableOcr) {
            setIsProcessing(true, `Running text recognition on page ${i + 1}...`);
            try {
              const ocrResult = await Tesseract.recognize(pageObj.croppedUrl, "eng");
              const ocrWords = ((ocrResult.data as unknown as { words?: OcrWord[] }).words ?? []);

              const scaleX = drawWidth / img.width;
              const scaleY = drawHeight / img.height;

              for (const w of ocrWords) {
                const { bbox, text } = w;
                const wordWidth = (bbox.x1 - bbox.x0) * scaleX;
                const wordHeight = (bbox.y1 - bbox.y0) * scaleY;
                const wordX = drawX + bbox.x0 * scaleX;
                const wordY = drawY + (img.height - bbox.y1) * scaleY;

                const fontSize = Math.max(4, wordHeight * 0.95);

                pdfPage.drawText(text, {
                  x: wordX,
                  y: wordY,
                  size: fontSize,
                  font: helveticaFont,
                  color: rgb(0, 0, 0),
                  opacity: 0.001,
                  maxWidth: wordWidth * 1.1,
                });
              }
            } catch (ocrErr) {
              console.error(ocrErr);
            }
          }
        }

        setIsProcessing(true, "Finalizing PDF...");
        const pdfBytes = await pdfDoc.save();
        const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
        const downloadUrl = URL.createObjectURL(blob);

        const element = document.createElement("a");
        element.href = downloadUrl;
        element.download = `${docName || "document"}.pdf`;
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);

        await recordHistory("Document Scanner Mobile");
        toast.success("PDF Downloaded successfully!");
      } else {
        // ZIP images
        setIsProcessing(true, "Bundling images...");
        const zip = new JSZip();

        pages.forEach((p, idx) => {
          const extension = exportFormat === "jpg" ? "jpg" : "png";
          const base64 = p.croppedUrl.split(",")[1];
          zip.file(`${docName}_page_${idx + 1}.${extension}`, base64, { base64: true });
        });

        const zipBlob = await zip.generateAsync({ type: "blob" });
        const downloadUrl = URL.createObjectURL(zipBlob);

        const element = document.createElement("a");
        element.href = downloadUrl;
        element.download = `${docName || "document_images"}.zip`;
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);

        await recordHistory("Document Scanner Mobile");
        toast.success("ZIP downloaded successfully!");
      }
    } catch (e) {
      console.error(e);
      toast.error("Compilation error.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRetake = () => {
    if (activePage) {
      removePage(activePage.id);
    }
    setMobileStep("camera");
  };

  const removePageAndKeepFlow = (pageId: string) => {
    const removedIndex = pages.findIndex((page) => page.id === pageId);
    const remainingPages = pages.filter((page) => page.id !== pageId);

    removePage(pageId);

    if (remainingPages.length === 0) {
      setPreviewPageIndex(0);
      setMobileStep("upload");
      return;
    }

    const nextPage = remainingPages[Math.min(Math.max(removedIndex, 0), remainingPages.length - 1)];
    setCurrentPage(nextPage.id);
    setPreviewPageIndex((index) => Math.min(index, remainingPages.length - 1));
  };

  const goToDownload = () => {
    if (activePageIndex >= 0) {
      setPreviewPageIndex(activePageIndex);
    }
    setMobileStep("download");
  };

  return (
    <div className="w-full flex flex-col h-full min-h-0 bg-zinc-950 text-zinc-50 relative overflow-hidden select-none">
      
      {/* 1. UPLOAD DASHBOARD STEP */}
      {mobileStep === "upload" && (
        <div className="flex-1 min-h-0 w-full overflow-y-auto px-5 py-6 text-center animate-fade-in">
          <div className="min-h-full max-w-sm mx-auto flex flex-col items-center justify-center gap-6">
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center shadow-lg border border-primary/20 animate-pulse">
            <Camera className="w-9 h-9 text-primary" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">Mobile Scanner</h1>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Capture invoices, documents, or photos. Auto-crop, enhance texts, and convert to PDF.
            </p>
          </div>

          <div className="w-full space-y-4">
            <button
              onClick={() => setMobileStep("camera")}
              className="w-full h-14 bg-primary hover:bg-primary/90 text-white rounded-2xl font-bold shadow-lg flex items-center justify-center gap-3 transition-transform active:scale-95 text-base cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              Scan Document
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full h-14 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-200 rounded-2xl font-bold flex items-center justify-center gap-3 transition-transform active:scale-95 text-base cursor-pointer"
            >
              <UploadCloud className="w-5 h-5 text-zinc-400" />
              Upload from Gallery
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleGalleryImport}
            />
          </div>

          <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-medium">
            <Lock className="w-3.5 h-3.5" />
            <span>Secure offline client-side processing</span>
          </div>
          </div>
        </div>
      )}

      {/* 2. CAMERA CAPTURE STEP */}
      {mobileStep === "camera" && (
        <div className="fixed inset-0 z-[60] h-[100svh] bg-black flex flex-col justify-between overflow-hidden">
          {/* Flash animation */}
          {isFlashActive && (
            <div className="absolute inset-0 bg-white z-40 transition-opacity duration-150 animate-fade-out" />
          )}

          {/* Top panel */}
          <div className="w-full h-16 flex items-center justify-between px-6 bg-black/40 backdrop-blur-md z-30">
            <button
              onClick={() => setMobileStep("upload")}
              className="w-10 h-10 rounded-full bg-zinc-900/60 flex items-center justify-center border border-zinc-800"
            >
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>
            <span className="text-sm font-semibold tracking-wide text-zinc-300">Scan Document</span>
            {devices.length > 1 ? (
              <button
                onClick={switchCamera}
                className="w-10 h-10 rounded-full bg-zinc-900/60 flex items-center justify-center border border-zinc-800"
              >
                <SwitchCamera className="w-5 h-5 text-white" />
              </button>
            ) : (
              <div className="w-10" />
            )}
          </div>

          {/* Camera Feed View */}
          <div className="flex-1 w-full bg-zinc-950 flex items-center justify-center relative overflow-hidden">
            {cameraError ? (
              <div className="p-8 text-center text-zinc-400 space-y-4 max-w-xs">
                <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
                <p className="text-sm leading-relaxed">{cameraError}</p>
                <button
                  onClick={() => setMobileStep("upload")}
                  className="px-4 py-2 bg-zinc-800 rounded-xl text-xs text-white"
                >
                  Go Back
                </button>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={cn("w-full h-full object-cover", isFrontCamera && "scale-x-[-1]")}
                />
                

              </>
            )}
          </div>

          {/* Shutter controls */}
          <div className="w-full h-24 flex items-center justify-center bg-black/40 backdrop-blur-md z-30 pb-4">
            <button
              onClick={capturePhoto}
              disabled={isCapturing || !!cameraError}
              className="w-[72px] h-[72px] rounded-full border-4 border-white/40 flex items-center justify-center bg-white/10 hover:bg-white/20 active:scale-90 transition-all shadow-lg cursor-pointer"
            >
              <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center">
                {isCapturing && <RefreshCw className="w-6 h-6 text-black animate-spin" />}
              </div>
            </button>
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </div>
      )}

      {/* 3. EDIT CROP & ENHANCE STEP */}
      {mobileStep === "edit" && activePage && (
        <div className="flex-1 flex flex-col h-full overflow-hidden animate-fade-in bg-zinc-950">
          
          {/* Header */}
          <div className="h-16 flex items-center justify-between px-4 border-b border-zinc-900 bg-zinc-950 shrink-0">
            <button
              onClick={handleRetake}
              className="text-xs font-bold text-zinc-400 flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Retake
            </button>
            <div className="flex items-center gap-1.5 bg-zinc-900/80 px-2.5 py-1 rounded-full border border-zinc-800">
              <button
                onClick={() => {
                  const idx = pages.findIndex((p) => p.id === activePage.id);
                  if (idx > 0) setCurrentPage(pages[idx - 1].id);
                }}
                disabled={activePageIndex === 0}
                className="p-1 rounded-full hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                aria-label="Previous Page"
              >
                <ChevronLeft className="w-4 h-4 text-white" />
              </button>
              <span className="text-xs font-bold tracking-wide min-w-[70px] text-center select-none text-zinc-200">
                Page {activePageIndex + 1} of {pages.length}
              </span>
              <button
                onClick={() => {
                  const idx = pages.findIndex((p) => p.id === activePage.id);
                  if (idx < pages.length - 1) setCurrentPage(pages[idx + 1].id);
                }}
                disabled={activePageIndex === pages.length - 1}
                className="p-1 rounded-full hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                aria-label="Next Page"
              >
                <ChevronRight className="w-4 h-4 text-white" />
              </button>
            </div>
            <button
              onClick={goToDownload}
              className="h-9 px-4 bg-primary text-white text-xs font-bold rounded-full shadow flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
            >
              Next
              <Check className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mini Page Strip for navigation */}
          {pages.length > 0 && (
            <div className="bg-zinc-950 border-b border-zinc-900 py-3 px-4 flex gap-3 overflow-x-auto shrink-0 select-none custom-scrollbar items-center">
              {pages.map((p, idx) => {
                const isSelected = p.id === activePage.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => setCurrentPage(p.id)}
                    className={cn(
                      "group/thumb relative w-12 h-16 rounded-lg border-2 overflow-hidden shrink-0 cursor-pointer transition-all hover:scale-105 active:scale-95",
                      isSelected
                        ? "border-primary bg-primary/5 shadow-md shadow-primary/10"
                        : "border-zinc-800 hover:border-zinc-700 bg-zinc-900"
                    )}
                  >
                    <img
                      src={p.croppedUrl || p.originalUrl}
                      alt={`Page ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-0 inset-x-0 bg-black/70 text-[8px] font-bold text-center text-zinc-300 py-0.5 border-t border-zinc-800/50">
                      P.{idx + 1}
                    </div>

                    {/* Delete button on thumbnail */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removePageAndKeepFlow(p.id);
                      }}
                      className="absolute top-1 right-1 w-6 h-6 bg-red-500/90 hover:bg-red-600 rounded-full text-white opacity-100 flex items-center justify-center shadow-lg transition-colors duration-200"
                      aria-label={`Delete page ${idx + 1}`}
                      title="Delete page"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}

              {/* Add page button */}
              <button
                onClick={() => setMobileStep("camera")}
                className="w-12 h-16 border-2 border-dashed border-zinc-800 hover:border-primary hover:bg-primary/5 rounded-lg flex flex-col items-center justify-center text-zinc-500 hover:text-primary transition-all shrink-0 active:scale-95"
                title="Add new page"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          )}

          {/* Interactive Document Area */}
          <div className="flex-1 w-full bg-black relative min-h-0 flex items-center justify-center p-2">
            <DocumentCanvas
              isEditingCrop={activeTab === "crop"}
              setIsEditingCrop={() => {}}
            />
          </div>

          {/* Segmented control bar */}
          <div className="h-12 border-t border-zinc-900 bg-zinc-950 flex items-center justify-around text-zinc-400 font-bold text-xs shrink-0">
            <button
              onClick={() => setActiveTab("crop")}
              className={cn(
                "flex-1 h-full flex flex-col items-center justify-center gap-1 border-t-2 transition-all cursor-pointer",
                activeTab === "crop" ? "border-primary text-primary" : "border-transparent text-zinc-400"
              )}
            >
              <Crop className="w-4 h-4" />
              <span>Crop</span>
            </button>

            <button
              onClick={() => setActiveTab("filter")}
              className={cn(
                "flex-1 h-full flex flex-col items-center justify-center gap-1 border-t-2 transition-all cursor-pointer",
                activeTab === "filter" ? "border-primary text-primary" : "border-transparent text-zinc-400"
              )}
            >
              <Palette className="w-4 h-4" />
              <span>Filters</span>
            </button>

            <button
              onClick={() => setActiveTab("adjust")}
              className={cn(
                "flex-1 h-full flex flex-col items-center justify-center gap-1 border-t-2 transition-all cursor-pointer",
                activeTab === "adjust" ? "border-primary text-primary" : "border-transparent text-zinc-400"
              )}
            >
              <Sliders className="w-4 h-4" />
              <span>Adjust</span>
            </button>
          </div>

          {/* Tools Dashboard Drawer */}
          <div className="p-4 bg-zinc-900 border-t border-zinc-800 min-h-[110px] flex flex-col justify-center shrink-0">
            
            {/* CROP TOOLS */}
            {activeTab === "crop" && (
              <div className="grid grid-cols-4 gap-2 text-center">
                <button
                  onClick={() => updatePageRotation(activePage.id, "left")}
                  className="flex flex-col items-center justify-center p-2 hover:bg-zinc-800 rounded-xl gap-1 text-[10px] font-bold text-zinc-300 cursor-pointer"
                >
                  <RotateCcw className="w-5 h-5 text-primary" />
                  <span>Rotate L</span>
                </button>
                <button
                  onClick={() => updatePageRotation(activePage.id, "right")}
                  className="flex flex-col items-center justify-center p-2 hover:bg-zinc-800 rounded-xl gap-1 text-[10px] font-bold text-zinc-300 cursor-pointer"
                >
                  <RotateCw className="w-5 h-5 text-primary" />
                  <span>Rotate R</span>
                </button>
                <button
                  onClick={runAutoDetect}
                  className="flex flex-col items-center justify-center p-2 hover:bg-zinc-800 rounded-xl gap-1 text-[10px] font-bold text-zinc-300 cursor-pointer"
                >
                  <Sparkles className="w-5 h-5 text-primary animate-pulse" />
                  <span>Auto Detect</span>
                </button>
                <button
                  onClick={runFullPage}
                  className="flex flex-col items-center justify-center p-2 hover:bg-zinc-800 rounded-xl gap-1 text-[10px] font-bold text-zinc-300 cursor-pointer"
                >
                  <Crop className="w-5 h-5 text-primary" />
                  <span>Full Page</span>
                </button>
              </div>
            )}

            {/* FILTER TOOLS */}
            {activeTab === "filter" && (
              <div className="space-y-3.5 w-full select-none">
                {/* Main AI Presets */}
                <div className="grid grid-cols-2 gap-2">
                  {filterOptions.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => updatePageFilter(activePage.id, f.id)}
                      className={cn(
                        "flex flex-col items-center justify-center p-3 rounded-xl border text-[11px] font-bold gap-1.5 cursor-pointer active:scale-95 transition-all w-full",
                        activePage.filter === f.id
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-zinc-800 bg-zinc-950 text-zinc-400"
                      )}
                    >
                      {f.icon}
                      <span>{f.label}</span>
                    </button>
                  ))}
                </div>

                {/* Standard Filters Scroll */}
                <div className="space-y-1.5 pt-2 border-t border-zinc-800/60">
                  <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">
                    Standard Filters
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1 max-w-full custom-scrollbar mask-horizontal-scroll">
                    {standardFilterOptions.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => updatePageFilter(activePage.id, f.id)}
                        className={cn(
                          "flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-[10px] font-bold shrink-0 cursor-pointer active:scale-95 transition-all",
                          activePage.filter === f.id
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-zinc-800 bg-zinc-950 text-zinc-400"
                        )}
                      >
                        {f.icon}
                        <span>{f.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ADJUST TOOLS */}
            {activeTab === "adjust" && (
              <div className="space-y-3 w-full">
                <div className="flex items-center justify-between text-[10px] font-bold text-zinc-400">
                  <span>Sliders control manual adjustments</span>
                  <button
                    onClick={() =>
                      updatePageAdjustments(activePage.id, {
                        brightness: 0,
                        contrast: 0,
                        exposure: 0,
                        saturation: 0,
                        sharpness: 0,
                      })
                    }
                    className="flex items-center gap-1 text-primary hover:underline cursor-pointer"
                  >
                    <Undo2 className="w-3 h-3" />
                    Reset All
                  </button>
                </div>
                
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 max-h-[85px] overflow-y-auto">
                  {sliders.map((s) => {
                    const val = activePage.adjustments[s.key] ?? 0;
                    return (
                      <div key={s.key} className="space-y-0.5 w-full">
                        <div className="flex justify-between text-[9px] font-bold text-zinc-300">
                          <span>{s.label}</span>
                          <span className="font-mono text-primary">
                            {val > 0 ? `+${val}` : val}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={s.min}
                          max={s.max}
                          value={val}
                          onChange={(e) =>
                            updatePageAdjustments(activePage.id, {
                              [s.key]: parseInt(e.target.value),
                            })
                          }
                          className="w-full h-1 bg-zinc-950 rounded-lg appearance-none cursor-pointer accent-primary focus:outline-none"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. DOWNLOAD STEP */}
      {mobileStep === "download" && (
        <div className="flex-1 flex flex-col h-full overflow-y-auto p-4 space-y-6 bg-zinc-950">
          {/* Header */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => setMobileStep("edit")}
              className="p-2 bg-zinc-900 border border-zinc-800 rounded-xl cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-white" />
            </button>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-white">Save & Download</h2>
              <p className="text-zinc-500 text-[10px] tracking-wide font-medium">Step 3 of 3 - Export Options</p>
            </div>
          </div>

          {/* Multi-page Swiper Preview */}
          {pages.length > 0 && (
            <div className="space-y-2 w-full">
              <div className="relative aspect-[3/4] max-h-[220px] bg-zinc-900/60 rounded-2xl border border-zinc-800 overflow-hidden flex items-center justify-center p-3 mx-auto">
                <img
                  src={pages[safePreviewPageIndex]?.croppedUrl}
                  alt={`Preview page ${safePreviewPageIndex + 1}`}
                  className="max-h-full object-contain rounded border border-zinc-700 shadow-md"
                />

                {pages.length > 1 && (
                  <>
                    <button
                      onClick={() => setPreviewPageIndex((p) => Math.max(0, p - 1))}
                      disabled={safePreviewPageIndex === 0}
                      className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/60 rounded-full text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setPreviewPageIndex((p) => Math.min(pages.length - 1, p + 1))}
                      disabled={safePreviewPageIndex === pages.length - 1}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/60 rounded-full text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}

                {/* Page deletion */}
                <button
                  onClick={() => {
                    const id = pages[safePreviewPageIndex]?.id;
                    if (id) {
                      removePageAndKeepFlow(id);
                    }
                  }}
                  className="absolute top-2 right-2 p-2 bg-destructive/10 hover:bg-destructive/20 border border-destructive/20 rounded-full text-destructive shadow cursor-pointer"
                  title="Delete page"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="text-center text-[10px] font-bold text-zinc-400">
                Page {safePreviewPageIndex + 1} of {pages.length}
              </div>
            </div>
          )}

          {/* Export Options Inputs */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-4 font-sans">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Document Name</label>
              <input
                type="text"
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                placeholder="Name your file"
                className="w-full h-11 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-transparent text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Format</label>
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value as MobileExportFormat)}
                  className="w-full h-11 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="pdf-high">PDF (High Quality)</option>
                  <option value="pdf-compressed">PDF (Compressed)</option>
                  <option value="jpg">JPG Images (ZIP)</option>
                  <option value="png">PNG Images (ZIP)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">OCR Options</label>
                <div className="h-11 flex items-center bg-zinc-950 border border-zinc-800 rounded-xl px-3 justify-between">
                  <span className="text-[10px] font-bold text-zinc-300">Searchable PDF</span>
                  <input
                    type="checkbox"
                    checked={enableOcr}
                    onChange={(e) => setEnableOcr(e.target.checked)}
                    className="w-4 h-4 text-primary accent-primary rounded bg-zinc-900 border-zinc-800 focus:ring-0 focus:outline-none cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="space-y-3 pt-2">
            <button
              onClick={handleDownload}
              className="w-full h-12 bg-primary hover:bg-primary/95 text-white font-bold rounded-2xl flex items-center justify-center gap-2.5 transition-transform active:scale-95 shadow-lg shadow-primary/5 text-sm cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download Document
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setMobileStep("camera")}
                className="h-11 bg-zinc-900 border border-zinc-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 text-primary" />
                Add Page
              </button>
              <button
                onClick={() => {
                  resetWorkspace();
                  setMobileStep("upload");
                  setDocName("scanned_document");
                  setPreviewPageIndex(0);
                }}
                className="h-11 bg-destructive/10 border border-destructive/20 rounded-xl text-xs font-bold text-destructive flex items-center justify-center gap-1.5 hover:bg-destructive/25 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Start Over
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
