"use client";

import { useState, useEffect } from "react";
import { UploadZone } from "@/components/upload-zone";
import { Button } from "@/components/ui/button";
import { Sparkles, FileDown, ArrowLeft, Loader2, RefreshCw, CheckCircle, AlertCircle } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { recordHistory } from "@/lib/utils";

interface JobStatus {
  jobId: string;
  status: "processing" | "completed" | "failed";
  progress: number;
  totalPages: number;
  currentPage: number;
  fileName: string;
  originalPreview: string;
  enhancedPreview: string;
  error: string | null;
}

export default function EnhancePdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<JobStatus | null>(null);
  const [previewMode, setPreviewMode] = useState<"slider" | "side-by-side">("slider");
  const [sliderPosition, setSliderPosition] = useState(50);
  const [backendUrl, setBackendUrl] = useState<string>("");

  // Fetch remote backend URL if configured on page load
  useEffect(() => {
    fetch("/api/enhance/config")
      .then((res) => res.json())
      .then((data) => {
        if (data.backendUrl) {
          setBackendUrl(data.backendUrl.replace(/\/$/, ""));
        }
      })
      .catch((err) => console.error("Failed to load backend config:", err));
  }, []);

  const handleUpload = (files: File[]) => {
    if (files.length > 0) {
      setFile(files[0]);
      setJobId(null);
      setStatus(null);
    }
  };

  const handleEnhance = async () => {
    if (!file) return;

    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append("file", file);

      const uploadUrl = backendUrl ? `${backendUrl}/api/enhance` : "/api/enhance";
      const response = await fetch(uploadUrl, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to start enhancement job");
      }

      setJobId(data.jobId);
      toast.success("AI PDF Enhancement started successfully!");
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      toast.error(errorMessage);
      reset();
    } finally {
      setIsUploading(false);
    }
  };

  // Poll status when jobId is set
  useEffect(() => {
    if (!jobId) return;

    let pollInterval: NodeJS.Timeout;

    const checkStatus = async () => {
      try {
        const statusUrl = backendUrl ? `${backendUrl}/api/enhance/${jobId}` : `/api/enhance/${jobId}`;
        const response = await fetch(statusUrl);
        if (!response.ok) {
          throw new Error("Failed to check status");
        }
        const data: JobStatus = await response.json();
        setStatus(data);

        if (data.status === "completed") {
          toast.success("PDF auto-enhancement complete!");
          recordHistory("AI PDF Enhancer");
          clearInterval(pollInterval);
        } else if (data.status === "failed") {
          toast.error(data.error || "Enhancement failed. Check file properties.");
          clearInterval(pollInterval);
        }
      } catch (error) {
        console.error("Polling error:", error);
      }
    };

    // Initial check and then check every 1.5 seconds
    checkStatus();
    pollInterval = setInterval(checkStatus, 1500);

    return () => clearInterval(pollInterval);
  }, [jobId]);

  const reset = () => {
    setFile(null);
    setJobId(null);
    setStatus(null);
  };

  const isProcessing = jobId && status?.status === "processing";
  const isFailed = status?.status === "failed";
  const isCompleted = status?.status === "completed";

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in p-4 sm:p-6 md:p-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/dashboard">
          <Button variant="ghost" size="icon" className="rounded-full hover:bg-muted/50">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-purple-500" />
            AI PDF Enhancer
          </h1>
          <p className="text-muted-foreground mt-1">
            Build clean, sharp, high-contrast, straightened documents in seconds. No complex settings.
          </p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* Upload State */}
        {!file && (
          <motion.div
            key="upload"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
          >
            <UploadZone
              onUpload={handleUpload}
              maxFiles={1}
              title="Upload PDF to enhance with AI"
              description="Drag & drop your blurry, faded, or scanned document here"
            />
          </motion.div>
        )}

        {/* Selected File & Ready to Enhance State */}
        {file && !jobId && (
          <motion.div
            key="enhance-action"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="glass-panel rounded-[20px] p-6 sm:p-8 space-y-8 text-center bg-card border border-border shadow-sm"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 bg-secondary/50 border border-border rounded-xl">
              <div className="flex items-center gap-3 text-left min-w-0">
                <Sparkles className="w-6 h-6 text-purple-500 shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium truncate text-foreground">{file.name}</p>
                  <p className="text-sm text-muted-foreground font-mono">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                onClick={reset}
                disabled={isUploading}
                className="shrink-0 self-end sm:self-auto hover:bg-destructive/10 hover:text-destructive"
              >
                Change File
              </Button>
            </div>

            <Button
              className="w-full shadow-lg shadow-purple-500/10 bg-purple-600 hover:bg-purple-700 text-white"
              size="lg"
              onClick={handleEnhance}
              disabled={isUploading}
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Uploading PDF to processor...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 mr-2" />
                  Enhance PDF
                </>
              )}
            </Button>
          </motion.div>
        )}

        {/* Processing State */}
        {isProcessing && (
          <motion.div
            key="processing"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="glass-panel rounded-[20px] p-8 sm:p-12 text-center space-y-8 bg-card border border-border shadow-md flex flex-col items-center"
          >
            <div className="relative flex items-center justify-center">
              <div className="absolute w-24 h-24 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin" />
              <div className="w-20 h-20 bg-purple-500/10 rounded-full flex items-center justify-center">
                <Sparkles className="w-10 h-10 text-purple-500 animate-pulse" />
              </div>
            </div>

            <div className="space-y-3 w-full max-w-md">
              <h2 className="text-2xl font-bold text-foreground">AI Enhancement In Progress</h2>
              <p className="text-muted-foreground text-sm">
                {status?.totalPages && status?.currentPage
                  ? `Processing page ${status.currentPage} of ${status.totalPages}...`
                  : "Analyzing pages and preparing image pipeline..."}
              </p>

              {/* Progress Bar */}
              <div className="w-full bg-secondary rounded-full h-3.5 mt-4 overflow-hidden border border-border">
                <div
                  className="bg-purple-600 h-full rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${status?.progress || 0}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-muted-foreground font-mono mt-1">
                <span>{status?.progress || 0}% Completed</span>
                <span>Auto-optimizing layout</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-left border-t border-border pt-6 w-full max-w-md text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                Denoising scan grain
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                Deskewing page rotation
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                Smoothing backgrounds
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                Sharpening text glyphs
              </div>
            </div>
          </motion.div>
        )}

        {/* Failed State */}
        {isFailed && (
          <motion.div
            key="failed"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="glass-panel rounded-[20px] p-8 sm:p-12 text-center space-y-6 bg-card border border-destructive/20 shadow-md flex flex-col items-center"
          >
            <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center">
              <AlertCircle className="w-10 h-10 text-destructive" />
            </div>
            <h2 className="text-2xl font-bold text-foreground">Enhancement Failed</h2>
            <p className="text-muted-foreground max-w-md">
              {status?.error || "We encountered an error processing your PDF. Please ensure the file is not password-protected and is a valid document."}
            </p>
            <div className="flex gap-4">
              <Button size="lg" className="bg-purple-600 hover:bg-purple-700 text-white" onClick={reset}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            </div>
          </motion.div>
        )}

        {/* Completed State (Preview & Download) */}
        {isCompleted && status && (
          <motion.div
            key="completed"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="space-y-8"
          >
            <div className="glass-panel rounded-[20px] p-6 sm:p-8 text-center bg-card border border-border shadow-md flex flex-col items-center">
              <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="w-8 h-8 text-green-500" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">Your PDF is ready!</h2>
              <p className="text-muted-foreground">
                Visual anomalies, blur, contrast, and skew have been automatically resolved.
              </p>

              {/* Before / After Preview */}
              {status.originalPreview && status.enhancedPreview && (
                <div className="w-full mt-8 border-t border-border pt-8 space-y-6">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <h3 className="text-base font-bold text-foreground">Before / After Preview (Page 1)</h3>
                    
                    {/* View Switcher */}
                    <div className="flex bg-secondary p-1 rounded-lg border border-border shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewMode("slider")}
                        className={`px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                          previewMode === "slider"
                            ? "bg-card text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Interactive Slider
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewMode("side-by-side")}
                        className={`px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                          previewMode === "side-by-side"
                            ? "bg-card text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Side-by-Side
                      </button>
                    </div>
                  </div>

                  {previewMode === "slider" ? (
                    /* Interactive Image Comparison Slider */
                    <div className="relative w-full max-w-[420px] mx-auto rounded-xl border border-border overflow-hidden select-none bg-muted shadow-md">
                      {/* Original (Before) Image - Underneath (defines the height) */}
                      <img
                        src={status.originalPreview}
                        alt="Original"
                        className="w-full h-auto block object-contain bg-secondary"
                        draggable={false}
                      />
                      
                      {/* Enhanced (After) Image - Clipped overlay */}
                      <div
                        className="absolute inset-0 w-full h-full overflow-hidden"
                        style={{ clipPath: `polygon(0 0, ${sliderPosition}% 0, ${sliderPosition}% 100%, 0 100%)` }}
                      >
                        <img
                          src={status.enhancedPreview}
                          alt="Enhanced"
                          className="absolute inset-0 w-full h-full object-fill bg-card"
                          draggable={false}
                        />
                      </div>

                      {/* Divider Line */}
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-purple-500 z-10 pointer-events-none"
                        style={{ left: `${sliderPosition}%` }}
                      >
                        {/* Slider Handle */}
                        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-purple-600 border-2 border-white flex items-center justify-center shadow-lg text-white font-bold select-none text-sm z-30 cursor-ew-resize">
                          ↔
                        </div>
                      </div>

                      {/* Hidden Range Input for Interaction */}
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={sliderPosition}
                        onChange={(e) => setSliderPosition(Number(e.target.value))}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
                      />
                    </div>
                  ) : (
                    /* Side-by-Side Grid Layout */
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl mx-auto">
                      {/* Before Card */}
                      <div className="flex flex-col items-center w-full">
                        <span className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Original Page</span>
                        <div className="border border-border rounded-xl overflow-hidden bg-secondary/20 relative w-full flex items-center justify-center p-2 group">
                          <img
                            src={status.originalPreview}
                            alt="Original Page"
                            className="w-full h-auto max-h-[500px] object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                        </div>
                      </div>
                      {/* After Card */}
                      <div className="flex flex-col items-center w-full">
                        <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 mb-2 uppercase tracking-wider">AI Enhanced</span>
                        <div className="border border-purple-500/20 rounded-xl overflow-hidden bg-card relative w-full flex items-center justify-center p-2 group shadow-sm">
                          <img
                            src={status.enhancedPreview}
                            alt="Enhanced Page"
                            className="w-full h-auto max-h-[500px] object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-4 mt-8 w-full sm:w-auto">
                <Button
                  size="lg"
                  className="shadow-lg shadow-purple-500/10 min-w-[200px] bg-purple-600 hover:bg-purple-700 text-white"
                  render={
                    <a
                      href={backendUrl ? `${backendUrl}/api/enhance/${status.jobId}/download` : `/api/enhance/${status.jobId}/download`}
                      download
                    />
                  }
                >
                  <FileDown className="w-5 h-5 mr-2" />
                  Download Enhanced PDF
                </Button>
                <Button size="lg" variant="outline" onClick={reset}>
                  Enhance Another
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
